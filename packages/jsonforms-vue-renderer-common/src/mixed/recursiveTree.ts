import { Resolve, composePaths, type JsonSchema, type UISchemaElement } from '@jsonforms/core';
import { toRaw } from 'vue';
import { cardDiscriminatorIndex } from '../composition/choiceCards';
import { positionalArrayDefinition } from '../tuple/tupleSchema';

interface RecursiveTreeOptions {
  childrenProperty: string;
  labelProperty: string;
  detail?: UISchemaElement;
}

export interface RecursiveNode {
  data: unknown;
  schema: JsonSchema;
  label: string;
  path: string;
  depth: number;
  parent?: RecursiveNode;
  childCount: number;
  collection?: JsonSchema;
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
  return branches[cardDiscriminatorIndex(branches, data)] ?? schema;
}

function valueAt(data: unknown, name: string): unknown {
  return data && typeof data === 'object' && Object.prototype.hasOwnProperty.call(data, name)
    ? (data as Record<string, unknown>)[name]
    : undefined;
}

function collectionItem(collection: JsonSchema, index: number): JsonSchema | undefined {
  const tuple = positionalArrayDefinition(collection);
  if (!tuple) return collection.items as JsonSchema | undefined;
  const schema = tuple.prefix[index] ?? tuple.tail;
  return typeof schema === 'object' ? schema : {};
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
  ) {
    if (ancestors.has(value)) return;
    const schema = resolveRecursiveSchema(source, root) ?? source;
    const branch = nodeBranch(schema, root, value);
    const name = valueAt(value, options.labelProperty);
    const children = valueAt(value, options.childrenProperty);
    const collection = resolveRecursiveSchema(branch.properties?.[options.childrenProperty], root);
    const readonly = !!(
      parent?.readonly ||
      (parent?.collection as { readOnly?: boolean })?.readOnly ||
      (schema as { readOnly?: boolean }).readOnly ||
      (branch as { readOnly?: boolean }).readOnly
    );
    const node: RecursiveNode = {
      data: value,
      schema,
      label: typeof name === 'string' && name.trim() ? name : label,
      path,
      depth: parent ? parent.depth + 1 : 0,
      parent,
      childCount: Array.isArray(children) ? children.length : 0,
      collection,
      readonly,
      nameSchema: resolveRecursiveSchema(branch.properties?.[options.labelProperty], root),
    };
    nodes.push(node);
    if (!Array.isArray(children)) return;
    const childPath = composePaths(path, options.childrenProperty);
    ancestors.add(value);
    children.forEach((child, index) =>
      visit(
        child,
        (collection && collectionItem(collection, index)) || schema,
        composePaths(childPath, String(index)),
        String(index + 1),
        node,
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
  if (current && (!previous.parent || current.parent!.childCount >= previous.parent.childCount))
    return current;
  for (let parent = previous.parent; parent; parent = parent.parent) {
    const closest = nodes.find((node) => node.path === parent!.path);
    if (closest) return closest;
  }
  return nodes[0];
}
