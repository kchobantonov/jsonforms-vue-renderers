import { createAjv, type JsonSchema } from '@jsonforms/core';
import type Ajv from 'ajv';
import {
  isSchemaObject,
  mapSchemaChildren,
  type SchemaObject,
} from '@chobantonov/jsonforms-vue-renderer-common';

type Location = Readonly<{ scope: string; resource: string; path: string; node: SchemaObject }>;
type UriResolver = Ajv['opts']['uriResolver'];

export interface SchemaResourceView {
  schema: JsonSchema;
  unresolved: string[];
  projected: WeakMap<SchemaObject, SchemaObject>;
}

let defaultUriResolver: UriResolver | undefined;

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

function registered(ajv: Ajv, uri: string): unknown {
  try {
    return ajv.getSchema(uri)?.schema;
  } catch {
    return undefined;
  }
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

/** Translate lexical resources to document pointers for the Vue dispatcher. */
export function schemaResourceView(schema: JsonSchema, ajv: Ajv): SchemaResourceView {
  const projected = new WeakMap<SchemaObject, SchemaObject>();
  const unresolved = new Set<string>();
  if (!isSchemaObject(schema)) return { schema, unresolved: [], projected };

  const resolver = ajv.opts?.uriResolver ?? (defaultUriResolver ??= createAjv().opts.uriResolver);
  const resources = new Map<string, Location>();
  const anchors = new Map<string, string>();
  const nodes = new Map<string, Location>();
  const documents = new Map<string, SchemaObject>();
  const definitions = isSchemaObject(schema.definitions) ? schema.definitions : {};
  const root = collect(schema, '', undefined, '');
  if (!resources.has(root.resource)) resources.set(root.resource, root);

  function collect(
    node: SchemaObject,
    path: string,
    parent?: Location,
    supplied?: string,
  ): Location {
    const base = supplied ?? parent?.scope ?? '';
    const id =
      typeof node.$id === 'string'
        ? resolveUri(resolver, parent?.scope ?? '', node.$id)
        : undefined;
    // Ajv uses a registered key as the document's base only when it has no ID.
    const scope = id ?? base;
    const [resource, fragment] = scope.split('#', 2);
    const location = { node, path, scope, resource };
    nodes.set(path, location);
    if (!parent || id !== undefined) {
      if (fragment) anchors.set(anchorKey(resource, fragment), path);
      else if (!resources.has(resource)) resources.set(resource, location);
    }
    if (typeof node.$anchor === 'string') anchors.set(anchorKey(resource, node.$anchor), path);
    mapSchemaChildren(node, (child, keys) => {
      collect(child, pointer(path, keys), location);
      return child;
    });
    return location;
  }

  function load(resource: string) {
    const raw = registered(ajv, resource);
    if (raw === undefined) return undefined;
    const node = typeof raw === 'boolean' ? (raw ? {} : { not: {} }) : raw;
    if (!isSchemaObject(node)) return undefined;

    const declared = typeof node.$id === 'string' ? resolveUri(resolver, '', node.$id) : undefined;
    const alreadyLoaded =
      declared === undefined ? undefined : resources.get(declared.split('#', 1)[0]);
    if (alreadyLoaded) {
      resources.set(resource, alreadyLoaded);
      return alreadyLoaded;
    }

    let index = documents.size;
    let key = 'jsonformsExternal' + index;
    while (Object.prototype.hasOwnProperty.call(definitions, key) || documents.has(key))
      key = 'jsonformsExternal' + ++index;
    documents.set(key, node);
    const result = collect(node, '/definitions/' + part(key), undefined, resource);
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

  const pointers = new Map<string, string>();
  for (const location of nodes.values()) {
    const ref = location.node.$ref;
    if (typeof ref !== 'string') continue;
    const target = resolve(location, ref);
    if (target === undefined) unresolved.add(ref);
    else if (target !== ref) pointers.set(location.path, target);
  }
  if (unresolved.size || (!pointers.size && !documents.size))
    return { schema, unresolved: [...unresolved], projected };

  function rewrite(node: SchemaObject, path: string): SchemaObject {
    const view = mapSchemaChildren(node, (child, keys) => rewrite(child, pointer(path, keys)));
    const ref = pointers.get(path);
    if (ref !== undefined) view.$ref = ref;
    if (path) {
      delete view.$id;
      delete view.$anchor;
    }
    projected.set(node, view);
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
  return { schema: view as JsonSchema, unresolved: [], projected };
}
