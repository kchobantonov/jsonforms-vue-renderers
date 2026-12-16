// @vitest-environment jsdom
import { createAjv, type JsonSchema, type JsonSchema7 } from '@jsonforms/core';
import { mount } from '@vue/test-utils';
import { computed, defineComponent, h, nextTick, ref } from 'vue';
import { expect, it } from 'vitest';
import {
  isolateValueSchema,
  flattenMixedTree,
  toMixedTreeNodeId,
  useMixedTree,
} from '@chobantonov/jsonforms-vue-renderer-common';

function setup(data: unknown, schema: JsonSchema, restrict = true) {
  const path = 'payload';
  const options = ref<{ confirmation?: { delete: string }; allowEmptyPropertyNames?: boolean }>({});
  const config = ref<{ allowEmptyPropertyNames?: boolean }>({});
  const control = ref({ data, path, schema, rootSchema: schema, enabled: true, readonly: false });
  const writes: unknown[] = [];
  let tree!: ReturnType<typeof useMixedTree>;
  const validator = createAjv();
  const wrapper = mount(
    defineComponent(() => {
      tree = useMixedTree({
        control: computed(() => ({
          ...control.value,
          config: config.value,
          uischema: { options: options.value },
        })),
        computedLabel: computed(() => 'Payload'),
        resolvedSchema: computed(() => schema),
        valueType: computed(() => (Array.isArray(control.value.data) ? 'array' : 'object')),
        handleChange: (target, value) => {
          expect(target).toBe(path);
          writes.push(value);
          control.value.data = value;
        },
        restrict: () => restrict,
        validator: () => validator,
      });
      return () => h('div');
    }),
  );

  const allVisible = () => flattenMixedTree(tree.treeNodes.value);
  const find = (...segments: string[]) =>
    allVisible().find((node) => node.segments.join('/') === segments.join('/'))!;
  const choose = (...segments: string[]) => {
    tree.activeNodeId.value = find(...segments).nodeId;
  };
  return {
    tree,
    allVisible,
    find,
    choose,
    control,
    options,
    config,
    writes,
    close: () => wrapper.unmount(),
  };
}

it('keeps a filtered-out renamed node selected and retains visible search ancestors', async () => {
  const { tree, allVisible, find, choose, control, close } = setup(
    { account: { customer: { label: 'Keep this' }, profile: {} }, unrelated: {} },
    { type: 'object' },
  );
  try {
    tree.treeSearch.value = 'customer';
    expect(allVisible().map(({ label }) => label)).toEqual(['Payload', 'account', 'customer']);
    choose('account', 'customer');
    const customer = find('account', 'customer');
    tree.startRename(customer);
    tree.renameValue.value = 'client';
    tree.commitRename(customer);
    await nextTick();
    expect(tree.treeSearch.value).toBe('customer');
    expect(allVisible().map(({ label }) => label)).toEqual(['Payload']);
    expect(tree.selectedNode.value?.segments).toEqual(['account', 'client']);
    expect(control.value.data).toMatchObject({ account: { client: { label: 'Keep this' } } });

    tree.treeSearch.value = 'label';
    expect(allVisible().map(({ label }) => label)).toEqual(['Payload']);
    tree.toggleShowPrimitives();
    expect(tree.treeRows.value.map(({ node: { label } }) => label)).toEqual([
      'Payload',
      'account',
      'client',
      'label',
    ]);
    choose('account', 'client', 'label');
    tree.toggleShowPrimitives();
    expect(tree.selectedNode.value?.segments).toEqual(['account', 'client', 'label']);
  } finally {
    close();
  }
});

it('rebases a selected descendant after deleting an earlier item and confirms only once', async () => {
  const { tree, find, choose, options, writes, close } = setup(
    Array.from({ length: 11 }, (_, index) => ({ name: `Person ${index}` })),
    { type: 'array', items: { type: 'object', properties: { name: { type: 'string' } } } },
  );
  try {
    tree.toggleShowPrimitives();
    choose('10', 'name');
    tree.treeSearch.value = 'name';
    const second = find('1');
    tree.deleteNode(second);
    expect(tree.needsDeleteConfirmation.value).toBe(true);
    expect(tree.deleteConfirmationMessage.value).toContain('This will remove all nested content.');
    tree.cancelDelete();
    expect(writes).toHaveLength(0);
    tree.deleteNode(second);
    tree.confirmDelete();
    tree.confirmDelete();
    await nextTick();
    expect(writes).toHaveLength(1);
    expect((writes[0] as Array<{ name: string }>)[9]?.name).toBe('Person 10');
    expect(tree.selectedNode.value?.segments).toEqual(['9', 'name']);
    expect(tree.treeSearch.value).toBe('name');

    options.value = { confirmation: { delete: 'never' } };
    tree.deleteNode(find('9'));
    expect(tree.needsDeleteConfirmation.value).toBe(false);
    await nextTick();
    expect(tree.activeNodeId.value).toBe(toMixedTreeNodeId('payload'));
  } finally {
    close();
  }
});

it('shows a plain delete prompt for empty and scalar values under the always policy', () => {
  const { tree, find, options, writes, close } = setup(
    { object: {}, array: [], scalar: 'value' },
    { type: 'object' },
  );
  try {
    tree.toggleShowPrimitives();
    options.value = { confirmation: { delete: 'always' } };
    for (const key of ['object', 'array', 'scalar']) {
      tree.deleteNode(find(key));
      expect(tree.needsDeleteConfirmation.value).toBe(true);
      expect(tree.deleteConfirmationMessage.value).toBe('Delete the selected value?');
      tree.cancelDelete();
    }
    expect(writes).toHaveLength(0);
  } finally {
    close();
  }
});

it('rechecks read-only, fixed tuple positions and parent collection limits', async () => {
  const schema: JsonSchema7 = {
    type: 'object',
    required: ['required'],
    minProperties: 1,
    properties: {
      required: { type: 'string' },
      locked: { type: 'object', readOnly: true },
      tuple: {
        type: 'array',
        items: [{ type: 'string' }],
        additionalItems: { type: 'string' },
        minItems: 2,
      },
    },
  };
  const { tree, find, control, writes, close } = setup(
    { required: 'required', locked: { child: 'locked' }, tuple: ['fixed', 'last'] },
    schema,
  );
  try {
    tree.toggleShowPrimitives();
    const required = find('required');
    const child = find('locked', 'child');
    expect(child.control.readonly).toBe(true);
    expect(child.canRename).toBe(false);
    for (const node of [required, child, find('tuple', '0'), find('tuple', '1')]) {
      expect(node.canDelete).toBe(false);
      tree.deleteNode(node);
    }
    const tuple = find('tuple');
    tree.deleteNode(tuple);
    expect(tree.needsDeleteConfirmation.value).toBe(true);
    control.value.readonly = true;
    tree.confirmDelete();
    expect(writes).toHaveLength(0);
    control.value.readonly = false;
    tree.deleteNode(tuple);
    control.value.data = { required: 'required', tuple: ['replacement'] };
    tree.confirmDelete();
    await nextTick();
    expect(writes).toHaveLength(0);
  } finally {
    close();
  }
});

it('renames and deletes exact literal segments without touching dotted neighbors', async () => {
  const { tree, find, control, close } = setup(
    { 'a.b': {}, a: { b: {} }, '': { 'has[0]': true }, unrelated: {} },
    { type: 'object' },
  );
  try {
    tree.toggleShowPrimitives();
    const dotted = find('a.b');
    expect(dotted.nodeId).not.toBe(find('a', 'b').nodeId);
    expect(dotted.needsIsolatedEditor).toBe(true);
    const bracketed = find('', 'has[0]');
    expect(bracketed.canRename).toBe(true);
    tree.startRename(bracketed);
    tree.renameValue.value = ' renamed.key ';
    tree.commitRename(bracketed);
    await nextTick();
    expect(tree.selectedNode.value?.segments).toEqual(['', ' renamed.key ']);
    expect(control.value.data).toMatchObject({ '': { ' renamed.key ': true } });
    tree.deleteNode(dotted);
    await nextTick();
    expect(control.value.data).toEqual({
      a: { b: {} },
      '': { ' renamed.key ': true },
      unrelated: {},
    });
    expect(tree.selectedNode.value?.segments).toEqual(['', ' renamed.key ']);
  } finally {
    close();
  }
});

it('validates mixed-tree names against the parent, even with restrict disabled', async () => {
  const schema: JsonSchema7 = {
    type: 'object',
    properties: { reserved: { type: 'string' } },
    definitions: { key: { pattern: '^[^!]*$' } },
    propertyNames: { $ref: '#/definitions/key' },
    additionalProperties: { type: 'string' },
  };
  const { tree, find, control, options, config, writes, close } = setup(
    { draft: 'value', occupied: 'keep' },
    schema,
    false,
  );
  try {
    tree.toggleShowPrimitives();
    config.value = { allowEmptyPropertyNames: true };
    options.value = { allowEmptyPropertyNames: false };
    const draft = find('draft');
    tree.startRename(draft);
    for (const name of ['', '   ', 'not!allowed', 'reserved', 'occupied']) {
      tree.renameValue.value = name;
      tree.commitRename(draft);
      expect(tree.renameError.value, name).toBeTruthy();
      expect(writes, name).toHaveLength(0);
    }

    options.value = {};
    tree.renameValue.value = '';
    tree.commitRename(draft);
    await nextTick();
    expect(tree.selectedNode.value?.segments).toEqual(['']);
    expect(tree.selectedNode.value?.needsIsolatedEditor).toBe(true);
    expect(control.value.data).toEqual({ '': 'value', occupied: 'keep' });
  } finally {
    close();
  }
});

it('intersects dynamic patterns after rename and preserves the original value', async () => {
  const schema: JsonSchema7 = {
    type: 'object',
    patternProperties: {
      '^text_': { type: 'string' },
      '^metric_': { type: 'number', minimum: 0 },
      _total$: { maximum: 10 },
    },
    additionalProperties: false,
  };
  const { tree, find, control, close } = setup({ text_amount: 'five' }, schema);
  try {
    tree.toggleShowPrimitives();
    const draft = find('text_amount');
    tree.startRename(draft);
    tree.renameValue.value = 'outside';
    tree.commitRename(draft);
    expect(tree.renameError.value).toBeTruthy();
    tree.renameValue.value = 'metric_total';
    tree.commitRename(draft);
    await nextTick();
    expect(control.value.data).toEqual({ metric_total: 'five' });
    expect(tree.selectedNode.value?.control.schema).toMatchObject({
      type: 'number',
      minimum: 0,
      maximum: 10,
    });
  } finally {
    close();
  }
});

it('applies Unicode patterns when renaming a mixed-tree property', async () => {
  const schema: JsonSchema = {
    type: 'object',
    patternProperties: { '^\\p{Letter}+$': { type: 'integer', minimum: 2 } },
    additionalProperties: false,
  };
  const { tree, find, control, close } = setup({ 東京: 5 }, schema);
  try {
    tree.toggleShowPrimitives();
    const node = find('東京');
    expect(node.control.schema).toMatchObject({ type: 'integer', minimum: 2 });
    tree.startRename(node);
    tree.renameValue.value = 'Éire';
    tree.commitRename(node);
    await nextTick();
    expect(control.value.data).toEqual({ Éire: 5 });
    expect(tree.selectedNode.value?.control.schema).toMatchObject({ type: 'integer', minimum: 2 });
  } finally {
    close();
  }
});

it('uses the owning object’s conjunctive schemas for editing and tree mutations', () => {
  const account: JsonSchema7 = {
    $ref: '#/definitions/fields',
    allOf: [{ $ref: '#/definitions/limits' }],
    propertyNames: { pattern: '^[^!]*$' },
  };
  const schema: JsonSchema = {
    type: 'object',
    properties: { account },
    definitions: {
      fields: {
        type: 'object',
        properties: {
          'metric.total': { type: 'number', minimum: 2 },
          'metric.locked': { type: 'number' },
        },
        required: ['metric.total'],
      },
      limits: {
        patternProperties: { '^metric': { maximum: 10 }, locked$: { readOnly: true } },
        minProperties: 3,
      },
    },
  };
  const data = { account: { 'metric.total': 5, 'metric.locked': 7, note: 'Original' } };
  const { tree, find, writes, close } = setup(data, schema);
  try {
    tree.toggleShowPrimitives();
    const total = find('account', 'metric.total');
    const locked = find('account', 'metric.locked');
    const note = find('account', 'note');
    expect(total.control.schema).toMatchObject({ type: 'number', minimum: 2, maximum: 10 });
    expect(total.canRename).toBe(false);
    expect(total.canDelete).toBe(false);
    expect(locked.control.readonly).toBe(true);
    expect(tree.updateIsolatedNode(locked.nodeId, 7, 9)).toBe(false);
    expect(tree.updateIsolatedNode(total.nodeId, 5, undefined)).toBe(false);
    expect(note.canDelete).toBe(false);
    tree.deleteNode(note);
    tree.startRename(note);
    tree.renameValue.value = 'not!allowed';
    tree.commitRename(note);
    expect(tree.renameError.value).toBeTruthy();
    expect(writes).toHaveLength(0);
    expect(tree.updateIsolatedNode(total.nodeId, 5, 6)).toBe(true);
    expect(writes).toEqual([
      { account: { 'metric.total': 6, 'metric.locked': 7, note: 'Original' } },
    ]);
  } finally {
    close();
  }
});

it('intersects item schemas and applies tuple ownership and length limits across branches', () => {
  const schema = {
    type: 'array',
    items: { type: 'number', minimum: 1 },
    allOf: [{ $ref: '#/definitions/limits' }, { prefixItems: [{ minimum: 3 }] }],
    definitions: { limits: { items: { maximum: 10 }, minItems: 2 } },
  } as JsonSchema;
  const { tree, find, writes, close } = setup([3, 7, 8], schema);
  try {
    tree.toggleShowPrimitives();
    expect(find('0').control.schema).toMatchObject({ type: 'number', minimum: 3, maximum: 10 });
    expect(find('1').control.schema).toMatchObject({ type: 'number', minimum: 1, maximum: 10 });
    expect(find('0').canDelete).toBe(false);
    expect(find('2').canDelete).toBe(true);
    tree.deleteNode(find('2'));
    expect(writes).toEqual([[3, 7]]);
    expect(find('1').canDelete).toBe(false);
    tree.deleteNode(find('1'));
    expect(writes).toHaveLength(1);
  } finally {
    close();
  }
});

it('retains isolated dynamic keys on clear and removes them only on Delete', () => {
  const { tree, find, writes, close } = setup(
    { 'text.note': 'Keep the key', 'qty.value': 5 },
    {
      type: 'object',
      patternProperties: {
        '^text': { type: 'string', minLength: 1 },
        '^qty': { type: 'number', minimum: 2 },
      },
    },
  );
  try {
    tree.toggleShowPrimitives();
    expect(tree.updateIsolatedNode(find('qty.value').nodeId, 5, undefined)).toBe(false);
    expect(tree.updateIsolatedNode(find('text.note').nodeId, 'Keep the key', undefined)).toBe(true);
    expect(writes).toEqual([{ 'text.note': '', 'qty.value': 5 }]);
    tree.deleteNode(find('text.note'));
    expect(writes).toEqual([{ 'text.note': '', 'qty.value': 5 }, { 'qty.value': 5 }]);
  } finally {
    close();
  }
});

it('keeps pointers to the original schema while validating the selected value', () => {
  const validator = createAjv();
  const schema: JsonSchema7 = {
    type: 'string',
    not: { $ref: '#/definitions/shortLowercase' },
  };
  const root: JsonSchema7 = {
    $id: 'https://example.invalid/tree-root',
    type: 'object',
    properties: { 'literal.key': schema },
    definitions: { shortLowercase: { type: 'string', maxLength: 4, pattern: '^[a-z]' } },
  };
  validator.compile(root);
  const isolated = validator.compile(isolateValueSchema(schema, root));
  expect(isolated('long lowercase')).toBe(true);
  expect(isolated('xxxx')).toBe(false);
  expect(isolated('Xxxx')).toBe(true);
});
