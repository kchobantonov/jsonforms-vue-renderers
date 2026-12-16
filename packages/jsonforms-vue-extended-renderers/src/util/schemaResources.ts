import { createAjv, type JsonSchema } from '@jsonforms/core';
import type Ajv from 'ajv';
import {
  isSchemaObject,
  mapSchemaChildren,
  type SchemaObject,
} from '@chobantonov/jsonforms-vue-renderer-common';

type Location = Readonly<{
  scope: string;
  resource: string;
  path: string;
  node: SchemaObject;
  content?: SchemaObject;
}>;
type UriResolver = Ajv['opts']['uriResolver'];

export interface SchemaResourceView {
  schema: JsonSchema;
  unresolved: string[];
  unsupported: string[];
  projected: WeakMap<SchemaObject, SchemaObject>;
}

let defaultUriResolver: UriResolver | undefined;
const originalSchemas = new WeakMap<SchemaObject, SchemaObject>();

function uriResolver(ajv: Ajv) {
  return ajv.opts?.uriResolver ?? (defaultUriResolver ??= createAjv().opts.uriResolver);
}

function resolveUri(resolver: UriResolver, base: string, id: string) {
  try {
    return resolver.resolve(base, id);
  } catch {
    return undefined;
  }
}

const part = (key: string) => key.replace(/~/g, '~0').replace(/\//g, '~1');
const pointer = (path: string, keys: string[]) =>
  path + keys.map((key) => '/' + part(key)).join('');

const anchorKey = (resource: string, fragment: string) => resource + '#' + fragment;

function registered(ajv: Ajv, uri: string, resources: ReadonlyMap<string, Location>) {
  try {
    const validator = ajv.getSchema(uri);
    return validator && { schema: validator.schema, baseId: validator.schemaEnv?.baseId };
  } catch (error) {
    if (ajv.opts?.addUsedSchema && needsActiveResource(error, resources))
      return registeredDocument(ajv, uri);
  }
}

function registeredDocument(ajv: Ajv, uri: string) {
  // getSchema compiles the resource in isolation, before the form can register
  // its own schema. Read the host's entry directly when it refers to the form.
  const entry = ajv.schemas?.[uri] ?? ajv.refs?.[uri];
  return typeof entry === 'object' ? { schema: entry.schema, baseId: entry.baseId } : undefined;
}

function needsActiveResource(error: unknown, resources: ReadonlyMap<string, Location>) {
  return (
    error instanceof Error &&
    'missingSchema' in error &&
    typeof error.missingSchema === 'string' &&
    resources.has(error.missingSchema)
  );
}

function atPointer(node: unknown, fragment: string): unknown {
  const keys = fragment
    .slice(1)
    .split('/')
    .map((key) => key.replace(/~1/g, '/').replace(/~0/g, '~'));
  for (const key of keys) {
    if (!node || typeof node !== 'object' || !Object.prototype.hasOwnProperty.call(node, key))
      return undefined;
    node = (node as SchemaObject)[key];
  }
  return node;
}

function scopedReferences(node: SchemaObject) {
  return ['$dynamicRef', '$recursiveRef'].flatMap((keyword) => {
    const ref = node[keyword];
    return typeof ref === 'string' ? [`${keyword}: ${ref}`] : [];
  });
}

function referencePointers(
  nodes: Iterable<Location>,
  resolve: (location: Location, ref: string) => string | undefined,
  requiredContent?: SchemaObject,
) {
  const pointers = new Map<string, string>();
  const unresolved = new Set<string>();
  const unsupported = new Set<string>();
  for (const location of nodes) {
    // Embedded schemas supply optional editor assistance for the outer form.
    const required = !location.content || location.content === requiredContent;
    if (required) for (const ref of scopedReferences(location.node)) unsupported.add(ref);
    const ref = location.node.$ref;
    if (typeof ref !== 'string') continue;
    const target = resolve(location, ref);
    if (target === undefined) {
      if (required) unresolved.add(ref);
    } else if (target !== ref) pointers.set(location.path, target);
  }
  return { pointers, unresolved: [...unresolved], unsupported: [...unsupported] };
}

function rewriteResources(
  schema: SchemaObject,
  documents: ReadonlyMap<string, SchemaObject>,
  pointers: ReadonlyMap<string, string>,
  projected: WeakMap<SchemaObject, SchemaObject>,
): JsonSchema {
  function rewrite(node: SchemaObject, path: string): SchemaObject {
    const view = mapSchemaChildren(node, (child, keys) => rewrite(child, pointer(path, keys)));
    const ref = pointers.get(path);
    if (ref !== undefined) view.$ref = ref;
    if (path) {
      delete view.$id;
      delete view.$anchor;
    }
    projected.set(node, view);
    originalSchemas.set(view, node);
    return view;
  }

  const view = rewrite(schema, '');
  if (documents.size) {
    view.definitions = {
      ...(view.definitions as SchemaObject | undefined),
      ...Object.fromEntries(
        [...documents].map(([key, node]) => [key, rewrite(node, '/definitions/' + part(key))]),
      ),
    };
  }
  return view as JsonSchema;
}

/** Translate lexical resources to document pointers for the Vue dispatcher. */
export function schemaResourceView(
  schema: JsonSchema,
  ajv: Ajv,
  requiredContent?: SchemaObject,
): SchemaResourceView {
  const projected = new WeakMap<SchemaObject, SchemaObject>();
  if (!isSchemaObject(schema)) return { schema, unresolved: [], unsupported: [], projected };

  const resolver = uriResolver(ajv);
  const resources = new Map<string, Location>();
  const anchors = new Map<string, string>();
  const nodes = new Map<string, Location>();
  const documents = new Map<string, SchemaObject>();
  const definitions = isSchemaObject(schema.definitions) ? schema.definitions : {};
  const root = collect(schema, '');
  if (!resources.has(root.resource)) resources.set(root.resource, root);

  function collect(
    node: SchemaObject,
    path: string,
    parent?: Location,
    registeredScope?: string,
    content?: SchemaObject,
  ): Location {
    const base = parent?.scope ?? '';
    const id = typeof node.$id === 'string' ? resolveUri(resolver, base, node.$id) : undefined;
    const scope = registeredScope ?? id ?? base;
    const [resource, fragment] = scope.split('#', 2);
    const location = { node, path, scope, resource, content };
    nodes.set(path, location);
    if (!parent || id !== undefined) indexResource(location, fragment);
    if (typeof node.$anchor === 'string') anchors.set(anchorKey(resource, node.$anchor), path);
    mapSchemaChildren(node, (child, keys) => {
      collect(
        child,
        pointer(path, keys),
        location,
        undefined,
        keys[0] === 'contentSchema' ? child : content,
      );
      return child;
    });
    return location;
  }

  function indexResource(location: Location, fragment: string | undefined) {
    const { resource, path } = location;
    if (fragment) anchors.set(anchorKey(resource, fragment), path);
    else if (!resources.has(resource)) resources.set(resource, location);
  }

  function load(resource: string) {
    const document = registered(ajv, resource, resources);
    if (!document) return undefined;
    const raw = document.schema;
    const node = typeof raw === 'boolean' ? (raw ? {} : { not: {} }) : raw;
    if (!isSchemaObject(node)) return undefined;

    // A validator can represent a nested resource whose relative $id was
    // resolved against a containing document when the host registered it.
    const scope = document.baseId || resource;
    const alreadyLoaded = resources.get(scope.split('#', 1)[0]);
    if (alreadyLoaded) {
      resources.set(resource, alreadyLoaded);
      return alreadyLoaded;
    }

    let index = documents.size;
    let key = 'jsonformsExternal' + index;
    while (Object.prototype.hasOwnProperty.call(definitions, key) || documents.has(key))
      key = 'jsonformsExternal' + ++index;
    documents.set(key, node);
    const result = collect(node, '/definitions/' + part(key), undefined, scope);
    resources.set(resource, result);
    return result;
  }

  function resolve(location: Location, ref: string) {
    const uri = resolveUri(resolver, location.scope, ref);
    if (uri === undefined) return undefined;
    const [resource, rawFragment = ''] = uri.split('#', 2);
    const target = resources.get(resource) ?? load(resource);
    if (!target) return undefined;
    let fragment: string;
    try {
      fragment = decodeURIComponent(rawFragment);
    } catch {
      return undefined;
    }
    if (!fragment) return '#' + target.path;
    if (!fragment.startsWith('/')) {
      const path = anchors.get(anchorKey(target.resource, fragment));
      return path === undefined ? undefined : '#' + path;
    }
    return atPointer(target.node, fragment) === undefined
      ? undefined
      : '#' + target.path + fragment;
  }

  // Resolving a reference can append registered resources to the same iterator.
  const { pointers, unresolved, unsupported } = referencePointers(
    nodes.values(),
    resolve,
    requiredContent,
  );
  if (unresolved.length || unsupported.length || (!pointers.size && !documents.size))
    return { schema, unresolved, unsupported, projected };

  return {
    schema: rewriteResources(schema, documents, pointers, projected),
    unresolved,
    unsupported,
    projected,
  };
}

export function contentSchemaResourceView(content: SchemaObject, root: JsonSchema, ajv: Ajv) {
  // The form may already be using a projected schema whose nested IDs were
  // removed. Resolve the editor annotation in its authored resource.
  const original = originalSchemas.get(content) ?? content;
  const source = isSchemaObject(root) ? (originalSchemas.get(root) ?? root) : root;
  const view = schemaResourceView(source as JsonSchema, ajv, original);
  if (view.unresolved.length || view.unsupported.length) return;
  return { schema: view.schema, content: view.projected.get(original) ?? original };
}
