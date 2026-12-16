import type { ControlElement, JsonSchema } from '@jsonforms/core';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json';
import { computed, ref } from 'vue';
import { expect, it, vi } from 'vitest';
import {
  createMixedRenderInfos,
  isMixedControl,
  needsDestructiveConfirmation,
  useMixedSelection,
} from '@chobantonov/jsonforms-vue-renderer-common';

const rootControl: ControlElement = { type: 'Control', scope: '#' };

it('drops only type-inapplicable conjunctions from the mixed rendering schema', () => {
  const objectProperties = { $ref: '#/definitions/contact' };
  const unresolved = { $ref: 'urn:example:unknown' };
  const arrayLimit = { minItems: 1 };
  const impossible = false as unknown as JsonSchema;
  const schema: JsonSchema = {
    type: ['array', 'object'],
    definitions: { contact: { properties: { channel: { type: 'string' } } } },
    items: { type: 'string' },
    allOf: [{ allOf: [objectProperties] }, unresolved, arrayLimit, impossible],
  };
  const [array, object] = createMixedRenderInfos(schema, schema, schema, rootControl, '', []);
  expect(array.resolvedSchema.items).toEqual({ type: 'string' });
  expect(array.resolvedSchema.allOf).toEqual([unresolved, arrayLimit, impossible]);
  expect(object.resolvedSchema.allOf).toEqual([
    { allOf: [objectProperties] },
    unresolved,
    impossible,
  ]);
  expect(schema.allOf).toEqual([{ allOf: [objectProperties] }, unresolved, arrayLimit, impossible]);
});

it('selects the mixed editor for an authored root control with an explicit empty schema', () => {
  const schema = {};
  expect(isMixedControl(rootControl, schema, { rootSchema: schema })).toBe(true);
});

it('selects the mixed editor from the bound schema inside a nullable object', () => {
  const schema: JsonSchema = {
    type: ['object', 'null'],
    properties: {
      name: { type: 'string' },
      value: { $ref: '#/definitions/value' },
      unknown: {},
    },
    definitions: { value: { type: ['number', 'string'] } },
  };
  const context = { rootSchema: schema };
  const matches = (scope: string) => isMixedControl({ ...rootControl, scope }, schema, context);
  expect(matches('#')).toBe(true);
  expect(matches('#/properties/name')).toBe(false);
  expect(matches('#/properties/value')).toBe(true);
  expect(matches('#/properties/unknown')).toBe(true);
  expect(matches('#/properties/missing')).toBe(false);
  expect(isMixedControl({ type: 'VerticalLayout', elements: [rootControl] }, schema, context)).toBe(
    true,
  );
});

function setup(
  data: unknown,
  path = 'value',
  formData: unknown = {},
  pendingEdits?: Parameters<typeof useMixedSelection>[0]['pendingEdits'],
  schema: JsonSchema = {
    type: ['boolean', 'string', 'integer', 'number', 'object', 'null'],
    default: 'schema default',
  },
) {
  const host = ref(formData);
  const control = ref({
    data,
    path,
    rootSchema: schema,
    enabled: true,
    visible: true,
    readonly: false,
    uischema: { options: { confirmation: { typeChange: undefined as string | undefined } } },
    config: {
      jsonformsExtended: {
        confirmation: { default: 'complex', renderers: { mixed: { typeChange: 'complex' } } },
      },
    },
  });
  const branches = computed(() =>
    createMixedRenderInfos(schema, schema, schema, rootControl, control.value.path, []),
  );
  const handleChange = vi.fn((_path: string, value: unknown) => {
    control.value.data = value;
  });
  const selection = useMixedSelection({
    control: computed(() => control.value),
    branches,
    clearable: () => true,
    formData: () => host.value,
    handleChange,
    pendingEdits,
  });
  return { control, host, handleChange, ...selection };
}

it('writes referenced object property defaults when selecting the object type', () => {
  const selection = setup(null, 'value', {}, undefined, {
    type: ['null', 'object'],
    allOf: [{ $ref: '#/definitions/contact' }],
    definitions: {
      contact: {
        properties: {
          channel: { type: 'string', default: 'Email' },
          active: { type: 'boolean', default: false },
        },
      },
    },
  });
  selection.selectType('object');
  expect(selection.handleChange).toHaveBeenCalledExactlyOnceWith('value', {
    channel: 'Email',
    active: false,
  });
});

it('abandons a requested type change when the host replaces the freshly flushed value', async () => {
  const selection = setup(
    'Before',
    'value',
    {},
    {
      pending: computed(() => true),
      async resolve(onFlushed) {
        selection.control.value.data = 'Flushed draft';
        onFlushed?.();
        selection.control.value.data = 'Host replacement';
        return true;
      },
    },
  );
  await selection.selectType('null');
  expect(selection.control.value.data).toBe('Host replacement');
  expect(selection.needsConfirmation.value).toBe(false);
  expect(selection.handleChange).not.toHaveBeenCalled();
});

it('retains a current value and keeps numeric editor intent separate from data', () => {
  const selection = setup(1.5);
  expect(selection.selected.value?.label).toBe('number');
  selection.selectType('number');
  selection.selectType('integer');
  expect(selection.selected.value?.label).toBe('integer');
  expect(selection.handleChange).not.toHaveBeenCalled();
  selection.control.value.path = 'other';
  expect(selection.selected.value?.label).toBe('number');
  selection.selectType('string');
  expect(selection.handleChange).toHaveBeenCalledWith('other', 'schema default');
  selection.selectType('null');
  expect(selection.handleChange).toHaveBeenLastCalledWith('other', null);
  selection.selectType(null);
  expect(selection.handleChange).toHaveBeenLastCalledWith('other', undefined);
});

it('confirms destructive changes, discards stale requests and rechecks permissions', () => {
  const selection = setup({ answer: 42 });
  selection.selectType('object');
  expect(selection.needsConfirmation.value).toBe(false);
  selection.selectType('null');
  expect(selection.needsConfirmation.value).toBe(true);
  selection.cancelTypeChange();
  expect(selection.handleChange).not.toHaveBeenCalled();
  selection.selectType('null');
  selection.control.value.data = { replacement: true };
  selection.confirmTypeChange();
  expect(selection.handleChange).not.toHaveBeenCalled();
  selection.selectType('string');
  selection.control.value.readonly = true;
  selection.confirmTypeChange();
  selection.selectType('null');
  expect(selection.handleChange).not.toHaveBeenCalled();
  selection.control.value.readonly = false;
  selection.selectType('string');
  selection.confirmTypeChange();
  selection.confirmTypeChange();
  expect(selection.handleChange).toHaveBeenCalledExactlyOnceWith('value', 'schema default');
});

it('cancels confirmation after replacing the row that owns an unchanged mixed field', () => {
  const row = { name: 'Original row', value: false };
  const selection = setup(false, 'rows.0.value', { rows: [row] });
  selection.control.value.uischema.options.confirmation.typeChange = 'always';
  selection.selectType('string');
  expect(selection.needsConfirmation.value).toBe(true);

  selection.host.value = { rows: [row, { name: 'Another row', value: true }] };
  expect(selection.needsConfirmation.value).toBe(true);
  selection.host.value = { rows: [{ name: 'Replacement row', value: false }] };
  expect(selection.needsConfirmation.value).toBe(false);
  selection.confirmTypeChange();
  expect(selection.handleChange).not.toHaveBeenCalled();

  selection.selectType('string');
  selection.confirmTypeChange();
  expect(selection.handleChange).toHaveBeenCalledExactlyOnceWith('rows.0.value', 'schema default');
});

it('abandons a mixed type change when a row is replaced after its pending edit settles', async () => {
  const selection = setup(
    false,
    'rows.0.value',
    { rows: [{ name: 'Original row', value: false }] },
    {
      pending: computed(() => true),
      async resolve(onFlushed) {
        onFlushed?.();
        selection.host.value = { rows: [{ name: 'Replacement row', value: false }] };
        return true;
      },
    },
  );
  await selection.selectType('string');
  expect(selection.needsConfirmation.value).toBe(false);
  expect(selection.handleChange).not.toHaveBeenCalled();
});

it('uses the old complex value to decide whether an empty string replacement needs confirmation', () => {
  const { input, expected } = behavior.find(({ id }) => id === 'confirmation-complex-old')!;
  const selection = setup(input.old);
  selection.control.value.rootSchema.default = input.new;
  const confirmation = selection.control.value.config.jsonformsExtended.confirmation;
  confirmation.renderers.mixed.typeChange = input.policy!;
  selection.selectType('string');
  expect(selection.needsConfirmation.value).toBe(expected.confirm);
  expect(selection.handleChange).not.toHaveBeenCalled();
  selection.cancelTypeChange();
  expect(selection.control.value.data).toEqual(input.old);
  selection.selectType('string');
  selection.confirmTypeChange();
  expect(selection.handleChange).toHaveBeenCalledExactlyOnceWith('value', input.new);
});

it('resolves confirmation policies and treats false as an existing value', () => {
  const selection = setup(false);
  const config = selection.control.value.config.jsonformsExtended.confirmation;
  config.default = 'always';
  selection.selectType('string');
  expect(selection.needsConfirmation.value).toBe(false);
  expect(selection.handleChange).toHaveBeenCalledWith('value', 'schema default');
  config.renderers.mixed.typeChange = 'always';
  selection.selectType('null');
  expect(selection.needsConfirmation.value).toBe(true);
  selection.cancelTypeChange();
  selection.control.value.uischema.options.confirmation.typeChange = 'never';
  selection.selectType('null');
  expect(selection.handleChange).toHaveBeenLastCalledWith('value', null);
  selection.control.value.uischema.options.confirmation.typeChange = 'invalid';
  config.renderers.mixed.typeChange = 'invalid';
  selection.selectType(null);
  expect(selection.needsConfirmation.value).toBe(true);
});

it.each([
  [undefined, false, false],
  [null, false, true],
  [false, false, true],
  [0, false, true],
  ['', false, true],
  [{}, false, true],
  [[], false, true],
  [{ child: {} }, true, true],
  [[{}], true, true],
] as const)(
  'applies delete policies to the value being discarded (%j)',
  (value, complex, always) => {
    expect(needsDestructiveConfirmation(value, 'delete', 'mixed')).toBe(complex);
    expect(
      needsDestructiveConfirmation(value, 'delete', 'mixed', {
        confirmation: { delete: 'always' },
      }),
    ).toBe(always);
  },
);

it('prevents clearing actual array positions and permits numeric object keys', () => {
  const array = setup('incoming', 'items.0', { items: ['incoming'] });
  expect(array.canClear.value).toBe(false);
  array.selectType(null);
  expect(array.handleChange).not.toHaveBeenCalled();
  array.selectType('null');
  expect(array.handleChange).toHaveBeenCalledWith('items.0', null);
  const object = setup('incoming', 'items.0', { items: { 0: 'incoming' } });
  expect(object.canClear.value).toBe(true);
  object.selectType(null);
  expect(object.handleChange).toHaveBeenCalledWith('items.0', undefined);
});

it('resolves a scoped reference and keeps numeric constraints and compatible defaults', () => {
  const scoped: JsonSchema = {
    type: ['number', 'integer', 'string'],
    default: 2,
    minimum: 1,
    multipleOf: 0.5,
    minLength: 4,
    contentEncoding: 'base64',
  };
  const schema: JsonSchema = {
    type: 'object',
    definitions: { mixed: scoped },
    properties: {
      'a.b/c~d': { $ref: '#/definitions/mixed' },
      other: { type: 'boolean' },
    },
  };
  const [number, integer, string] = createMixedRenderInfos(
    schema,
    scoped,
    schema,
    { type: 'Control', scope: '#/properties/a.b~1c~0d' },
    'a.b/c~d',
    [],
  );
  for (const branch of [number, integer]) {
    expect(branch).toMatchObject({
      resolvedSchema: { default: 2, minimum: 1, multipleOf: 0.5 },
      schema: { properties: { other: { type: 'boolean' } } },
    });
    expect(branch.resolvedSchema).not.toHaveProperty('minLength');
    expect(branch.schema.properties?.['a.b/c~d']).toEqual(branch.resolvedSchema);
  }
  expect(string.resolvedSchema).toMatchObject({ minLength: 4, contentEncoding: 'base64' });
  expect(string.resolvedSchema.minimum).toBeUndefined();
  expect(string.resolvedSchema.default).toBeUndefined();
  expect(schema.properties?.['a.b/c~d']).toEqual({ $ref: '#/definitions/mixed' });
});

it.each(['constructor', '__proto__', 'prototype'])(
  'narrows the literal property %s without touching the authored schema',
  (key) => {
    const source: JsonSchema = { type: ['number', 'string'], minLength: 2, minimum: 0 };
    const schema: JsonSchema = {
      type: 'object',
      properties: { [key]: source, untouched: { type: 'boolean' } },
    };
    const control: ControlElement = { type: 'Control', scope: `#/properties/${key}` };
    const [number, string] = createMixedRenderInfos(
      schema,
      source,
      schema,
      control,
      `rows.0.${key}`,
      [],
    );

    expect(number.path).toBe('rows.0');
    expect(number.schema.properties?.[key]).toEqual({ type: 'number', minimum: 0 });
    expect(string.schema.properties?.[key]).toEqual({ type: 'string', minLength: 2 });
    expect(string.schema.properties?.untouched).toEqual({ type: 'boolean' });
    expect(Object.hasOwn(string.schema.properties!, key)).toBe(true);
    expect(schema.properties?.[key]).toBe(source);
  },
);

it('retains generation intent on a delegated mixed object control', () => {
  const value: JsonSchema = {
    type: ['object', 'string'],
    properties: { name: { type: 'string' }, note: { type: 'string' } },
  };
  const schema: JsonSchema = { type: 'object', properties: { value } };
  const control: ControlElement = {
    type: 'Control',
    scope: '#/properties/value',
    options: { 'object-detail': 'gEnErAtE' },
  };
  const [object] = createMixedRenderInfos(schema, value, schema, control, 'value', []);
  expect(object.uischema).toMatchObject({
    scope: control.scope,
    options: { detail: 'GENERATE' },
  });
  expect(object.path).toBe('');
  expect(object.schema.properties?.value.type).toBe('object');
});

it.each([false, [{ type: 'string' }]])('preserves constrained array items (%j)', (items) => {
  const schema = {
    type: ['array', 'boolean'],
    items,
    additionalItems: false,
  } as unknown as JsonSchema;
  const [array, boolean] = createMixedRenderInfos(schema, schema, schema, rootControl, '', []);
  expect(array?.resolvedSchema.items).toEqual(items);
  expect(array?.resolvedSchema).toHaveProperty('additionalItems', false);
  expect(boolean?.resolvedSchema).not.toHaveProperty('items');
  expect(boolean?.resolvedSchema).not.toHaveProperty('additionalItems');
});

it('narrows the editing alternatives by type and carries the local validation option', () => {
  const first: JsonSchema = { type: 'string', maxLength: 5 };
  const second: JsonSchema = { type: 'integer', minimum: 8 };
  const schema: JsonSchema = {
    type: ['string', 'integer'],
    anyOf: [{ $ref: '#/definitions/short' }, second],
    definitions: { short: first },
  };
  const [text, count] = createMixedRenderInfos(
    schema,
    schema,
    schema,
    { ...rootControl, options: { validateActiveBranch: false, variant: 'tab' } },
    '',
    [],
  );
  expect(text.resolvedSchema.anyOf).toEqual([{ $ref: '#/definitions/short' }]);
  expect(count.resolvedSchema.anyOf).toEqual([second]);
  expect(count.resolvedSchema.anyOf?.[0]).toBe(second);
  expect(count.uischema.options).toMatchObject({ validateActiveBranch: false, variant: 'tab' });
  expect(schema.anyOf).toHaveLength(2);
});
