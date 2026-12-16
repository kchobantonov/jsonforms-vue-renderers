import { Resolve, composePaths, type JsonSchema, type UISchemaElement } from '@jsonforms/core';
import { toRaw } from 'vue';
import {
  cardDiscriminatorIndex,
  requiredBranchDiscriminatorKeys,
} from '../composition/choiceCards';
import {
  intersectValueSchemas,
  ownsProperty,
  propertyValueReadonly,
} from '../objects/additionalPropertySchema';
import { positionalArrayDefinition } from '../tuple/tupleSchema';

interface RecursiveTreeOptions {
  childrenProperty: string;
  labelProperty: string;
  detail?: string | UISchemaElement;
}

export interface RecursiveNode {
  data: unknown;
  schema: JsonSchema;
  branchSchema: JsonSchema;
  label: string;
  path: string;
  segments: string[];
  depth: number;
  parent?: RecursiveNode;
  childCount: number;
  collection?: JsonSchema;
  collectionConstraints?: JsonSchema[];
  nameSchema?: JsonSchema;
  readonly: boolean;
}

const references = new WeakMap<JsonSchema, Map<string, JsonSchema | undefined>>();

function resolveRecursiveSchema(
  schema: JsonSchema | undefined,
  root: JsonSchema,
): JsonSchema | undefined {
  if (!schema?.$ref) return schema;
  let entries = references.get(toRaw(root));
  if (!entries) references.set(toRaw(root), (entries = new Map()));
  const ref = schema.$ref;
  if (!entries.has(ref)) entries.set(ref, Resolve.schema(root, ref, root));
  return entries.get(ref) ?? schema;
}

export function recursiveTreeOptions(ui: UISchemaElement): RecursiveTreeOptions | undefined {
  const options = ui.options?.recursiveTree as Partial<RecursiveTreeOptions> | undefined;
  if (
    ui.type === 'Control' &&
    typeof options?.childrenProperty === 'string' &&
    options.childrenProperty.length &&
    typeof options.labelProperty === 'string' &&
    options.labelProperty.length
  )
    return options as RecursiveTreeOptions;
}

function nodeBranch(schema: JsonSchema, root: JsonSchema, data: unknown) {
  const alternatives = schema.oneOf ?? schema.anyOf;
  if (!alternatives?.length) return schema;
  const branches = alternatives.map((branch) => resolveRecursiveSchema(branch, root) ?? branch);
  const required = requiredBranchDiscriminatorKeys(branches, schema);
  return branches[cardDiscriminatorIndex(branches, data, required)] ?? schema;
}

function valueAt(data: unknown, name: string): unknown {
  return data && typeof data === 'object' && Object.prototype.hasOwnProperty.call(data, name)
    ? (data as Record<string, unknown>)[name]
    : undefined;
}

function nodePropertySchemas(
  schema: JsonSchema,
  branch: JsonSchema,
  root: JsonSchema,
  name: string,
) {
  const declarations = [branch, schema].flatMap(({ properties }) =>
    properties && ownsProperty(properties, name)
      ? (resolveRecursiveSchema(properties[name], root) ?? [])
      : [],
  );
  return [...new Set(declarations)];
}

function nodeNameSchema(schemas: JsonSchema[], root: JsonSchema) {
  if (schemas.length < 2) return schemas[0];
  const name = intersectValueSchemas(schemas, root);
  return schemas.some(propertyValueReadonly) ? { ...name, readOnly: true } : name;
}

function collectionItem(collection: JsonSchema, index: number): JsonSchema | undefined {
  const tuple = positionalArrayDefinition(collection);
  const schema = tuple ? (tuple.prefix[index] ?? tuple.tail) : collection.items;
  // A boolean item schema still owns this position. Give imported values an
  // editor while leaving their validity to the original collection schema.
  return typeof schema === 'boolean' ? {} : (schema as JsonSchema | undefined);
}

function isNodeReadonly(schema: JsonSchema, branch: JsonSchema, parent?: RecursiveNode) {
  return Boolean(
    parent?.readonly ||
    parent?.collectionConstraints?.some(propertyValueReadonly) ||
    (schema as { readOnly?: boolean }).readOnly ||
    (branch as { readOnly?: boolean }).readOnly,
  );
}

export function recursiveNodes(
  data: unknown,
  schema: JsonSchema,
  root: JsonSchema,
  path: string,
  options: RecursiveTreeOptions,
  fallback: string,
): RecursiveNode[] {
  const nodes: RecursiveNode[] = [];
  const ancestors = new Set<unknown>();

  function visit(
    value: unknown,
    source: JsonSchema,
    path: string,
    label: string,
    parent?: RecursiveNode,
    segments: string[] = [],
  ) {
    if (ancestors.has(value)) return;
    const schema = resolveRecursiveSchema(source, root) ?? source;
    const branch = nodeBranch(schema, root, value);
    const name = valueAt(value, options.labelProperty);
    const children = valueAt(value, options.childrenProperty);
    const collectionConstraints = nodePropertySchemas(
      schema,
      branch,
      root,
      options.childrenProperty,
    );
    const collection = collectionConstraints[0];
    const node: RecursiveNode = {
      data: value,
      schema,
      branchSchema: branch,
      label: typeof name === 'string' && name.trim() ? name : label,
      path,
      segments,
      depth: parent ? parent.depth + 1 : 0,
      parent,
      childCount: Array.isArray(children) ? children.length : 0,
      collection,
      collectionConstraints,
      readonly: isNodeReadonly(schema, branch, parent),
      nameSchema: nodeNameSchema(
        nodePropertySchemas(schema, branch, root, options.labelProperty),
        root,
      ),
    };
    nodes.push(node);
    if (!Array.isArray(children)) return;
    const childPath = composePaths(path, options.childrenProperty);
    ancestors.add(value);
    children.forEach((child, index) =>
      visit(
        child,
        collectionConstraints.map((part) => collectionItem(part, index)).find(Boolean) ?? schema,
        composePaths(childPath, String(index)),
        String(index + 1),
        node,
        [...segments, options.childrenProperty, String(index)],
      ),
    );
    ancestors.delete(value);
  }

  visit(data, schema, path, fallback);
  return nodes;
}

export function retainRecursiveSelection(
  nodes: RecursiveNode[],
  previous: RecursiveNode | undefined,
) {
  if (!previous) return nodes[0];
  if (previous.data && typeof previous.data === 'object') {
    const retained = nodes.find((node) => toRaw(node.data) === toRaw(previous.data));
    if (retained) return retained;
  }
  const current = nodes.find((node) => node.path === previous.path);
  if (current && siblingCount(current) >= siblingCount(previous)) return current;
  for (let parent = previous.parent; parent; parent = parent.parent) {
    const { path } = parent;
    const closest = nodes.find((node) => node.path === path);
    if (closest) return closest;
  }
  return nodes[0];
}

function siblingCount(node: RecursiveNode) {
  return node.parent?.childCount ?? 0;
}
