import type { JsonSchema } from '@jsonforms/core';
import { expect, it } from 'vitest';
import {
  createBranchDefault,
  recursiveNodes,
  recursiveTreeOptions,
  retainRecursiveSelection,
} from '@chobantonov/jsonforms-vue-renderer-common';

const file: JsonSchema = {
  type: 'object',
  properties: { kind: { const: 'file' }, name: { type: 'string', minLength: 2 } },
  required: ['kind', 'name'],
};
const folder: JsonSchema = {
  type: 'object',
  properties: {
    kind: { const: 'folder' },
    children: { type: 'array', items: { $ref: '#/definitions/node' } },
  },
  required: ['kind', 'children'],
};
const node: JsonSchema = {
  oneOf: [{ $ref: '#/definitions/file' }, { $ref: '#/definitions/folder' }],
};
const root: JsonSchema = { definitions: { file, folder, node } };
const options = { childrenProperty: 'children', labelProperty: 'name' };
const rows = (data: unknown, rootSchema = root) =>
  recursiveNodes(data, node, rootSchema, 'path', options, 'Root');

it('uses reference identity within each root and follows finite data, including invalid nodes', () => {
  const input = {
    kind: 'folder',
    name: 'Top',
    children: [{ kind: 'folder', children: [{ kind: 'file', name: '' }] }],
  };
  const tree = rows(input);
  expect(tree.map(({ label, path }) => [label, path])).toEqual([
    ['Top', 'path'],
    ['1', 'path.children.0'],
    ['1', 'path.children.0.children.0'],
  ]);
  expect(tree[2].nameSchema).toBe(file.properties!.name);
  const readonlyRoot: JsonSchema = {
    definitions: { ...root.definitions, folder: { ...folder, readOnly: true } as JsonSchema },
  };
  expect(rows(input, readonlyRoot).map(({ readonly }) => readonly)).toEqual([true, true, true]);
  expect(rows(input).some(({ readonly }) => readonly)).toBe(false);
  expect(rows({ kind: 'folder', children: [] })).toHaveLength(1);
});

it('keeps the selected node on move, then falls back to its parent after deletion', () => {
  const first = { kind: 'file', name: 'First' };
  const second = { kind: 'file', name: 'Second' };
  const third = { kind: 'file', name: 'Third' };
  const initial = rows({ kind: 'folder', children: [first, second, third] });
  const moved = rows({ kind: 'folder', children: [third, first, second] });
  expect(retainRecursiveSelection(moved, initial[2]).path).toBe('path.children.2');
  const removed = rows({ kind: 'folder', children: [second, first] });
  expect(retainRecursiveSelection(removed, moved[1])).toBe(removed[0]);
  const edited = rows({ kind: 'folder', children: [{ ...third, name: 'Edited' }, first, second] });
  expect(retainRecursiveSelection(edited, moved[1]).label).toBe('Edited');
});

it('stops object cycles without suppressing separate child positions', () => {
  const terminal = { kind: 'file', name: 'One' };
  const data: { kind: string; children: unknown[] } = { kind: 'folder', children: [] };
  data.children.push(data, terminal, terminal);
  expect(rows(data).map(({ path }) => path)).toEqual([
    'path',
    'path.children.1',
    'path.children.2',
  ]);
});

it('requires two named direct properties and keeps the authored detail', () => {
  const detail = { type: 'VerticalLayout', elements: [] };
  expect(
    recursiveTreeOptions({ type: 'Control', options: { recursiveTree: { ...options, detail } } }),
  ).toEqual({ ...options, detail });
  expect(
    recursiveTreeOptions({ type: 'Group', options: { recursiveTree: options } }),
  ).toBeUndefined();
  expect(
    recursiveTreeOptions({
      type: 'Control',
      options: { recursiveTree: { ...options, childrenProperty: '' } },
    }),
  ).toBeUndefined();
});

it('initializes a required discriminator without inventing names or descendants', () => {
  expect(createBranchDefault(file, root)).toEqual({ kind: 'file' });
  expect(createBranchDefault({ ...folder, default: { children: [] } }, root)).toEqual({
    kind: 'folder',
    children: [],
  });
});
