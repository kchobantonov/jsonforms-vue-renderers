// @vitest-environment jsdom
import { createAjv, type JsonSchema, type ValidationMode } from '@jsonforms/core';
import { mount } from '@vue/test-utils';
import type { ErrorObject } from 'ajv';
import { computed, defineComponent, h, markRaw, nextTick, provide, reactive } from 'vue';
import { afterEach, expect, it } from 'vitest';
import {
  additionalPropertySchema,
  requiresLiteralEditor,
  showAdditionalPropertyEditor,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { useAdditionalProperties } from '../src/util/useAdditionalProperties';

let unmount: (() => void) | undefined;
afterEach(() => unmount?.());

function setup(
  schema: JsonSchema,
  data: Record<string, unknown>,
  options: Record<string, unknown> = {},
) {
  const control = reactive({
    data,
    schema,
    rootSchema: schema,
    uischema: { type: 'Control', scope: '#', options },
    enabled: true,
    visible: true,
    readonly: false,
    path: 'labels',
  });
  const core = reactive({
    ajv: markRaw(createAjv()),
    validationMode: 'ValidateAndShow' as ValidationMode,
    errors: [] as ErrorObject[],
    additionalErrors: [] as ErrorObject[],
  });
  let editor!: ReturnType<typeof useAdditionalProperties>;
  const child = defineComponent(() => {
    editor = useAdditionalProperties(
      computed(() => control),
      (path, next) => {
        expect(path).toBe('labels');
        control.data = next as Record<string, unknown>;
      },
    );
    return () => h('div');
  });
  const wrapper = mount(
    defineComponent(() => {
      provide('jsonforms', {
        core,
        i18n: { translate: (_key: string, fallback: string) => fallback },
      });
      return () => h(child);
    }),
  );
  unmount = () => wrapper.unmount();
  return { control, core, editor };
}

it('intersects all matching patterns independently of order and fallback', () => {
  const first: JsonSchema = { type: 'number', minimum: 0, maximum: 999 };
  const second: JsonSchema = { type: 'integer', minimum: 10, maximum: 100 };
  for (const pairs of [
    [
      ['^x', first],
      ['x$', second],
    ],
    [
      ['x$', second],
      ['^x', first],
    ],
  ] as const) {
    const schema: JsonSchema = {
      type: 'object',
      additionalProperties: true,
      patternProperties: Object.fromEntries(pairs),
    };
    expect(additionalPropertySchema(schema, schema, 'x')).toEqual({
      type: 'integer',
      minimum: 10,
      maximum: 100,
    });
    expect(additionalPropertySchema(schema, schema, 'other')).toEqual({});
  }
  const left: JsonSchema = { type: 'object', properties: { left: { type: 'string' } } };
  const right: JsonSchema = { type: 'object', properties: { right: { type: 'integer' } } };
  const schema: JsonSchema = { type: 'object', patternProperties: { '^x': left, x$: right } };
  expect(additionalPropertySchema(schema, schema, 'x')).toEqual({ allOf: [left, right] });
  const projected = additionalPropertySchema(schema, schema, 'x');
  expect(createAjv().validate(projected, { left: 'valid', right: 0 })).toBe(true);
  expect(createAjv().validate(projected, { left: 'valid', right: 'invalid' })).toBe(false);
  expect(
    showAdditionalPropertyEditor({ additionalProperties: false }, { imported: 0 }, false),
  ).toBe(true);
});

it('keeps property admission and the value editor aligned when the host changes its validator', async () => {
  const schema: JsonSchema = {
    type: 'object',
    patternProperties: { '^.$': { type: 'integer', minimum: 2 } },
    additionalProperties: false,
  };
  const key = '𐐀';
  const { core, editor, control } = setup(schema, { [key]: 3 });
  const valueSchema = () => editor.items.value[0].schema;
  expect(valueSchema()).toMatchObject({ type: 'integer', minimum: 2 });

  core.ajv = markRaw(createAjv({ unicodeRegExp: false }));
  await nextTick();
  expect(core.ajv.validate(schema, control.data)).toBe(false);
  expect(valueSchema()).not.toMatchObject({ type: 'integer' });
  editor.openRename(key);
  expect(editor.renameDisabled.value).toBe(true);
  editor.renameValue.value = 'A';
  expect(editor.renameDisabled.value).toBe(false);
});

it('reserves declared names, rejects invalid drafts, and retains exact own keys', async () => {
  const { control, editor } = setup(
    {
      type: 'object',
      properties: { reserved: { type: 'string' } },
      propertyNames: { pattern: '^[^!]*$' },
      additionalProperties: { type: 'string' },
    },
    { 'existing.key': 'first' },
  );
  expect(editor.newPropertyError.value).toBe('');
  expect(editor.addPropertyDisabled.value).toBe(true);
  for (const name of ['reserved', 'existing.key', 'invalid!', '   ']) {
    editor.newPropertyName.value = name;
    expect(editor.newPropertyError.value).toBeTruthy();
    editor.addProperty();
    expect(control.data).toEqual({ 'existing.key': 'first' });
  }
  editor.newPropertyName.value = '__proto__';
  editor.addProperty();
  await nextTick();
  expect(Object.keys(control.data)).toEqual(['existing.key', '__proto__']);
  expect(Object.getPrototypeOf(control.data)).toBe(Object.prototype);
  expect(editor.updateLiteralValue('__proto__', '', 'second')).toBe(true);
  expect(editor.updateLiteralValue('__proto__', '', 'stale')).toBe(false);
  expect(editor.updateLiteralValue('__proto__', 'second', undefined)).toBe(true);
  expect(Object.hasOwn(control.data, '__proto__')).toBe(true);
  expect(requiresLiteralEditor('items[0]')).toBe(false);

  await nextTick();
  editor.openRename('existing.key');
  editor.renameValue.value = '  precise name  ';
  editor.confirmRename();
  expect(control.data['  precise name  ']).toBe('first');
  expect(control.data).not.toHaveProperty(['existing.key']);
});

it('uses full object bounds, required keys, and rechecks confirmed deletion', async () => {
  const { control, editor } = setup(
    {
      type: 'object',
      additionalProperties: { type: 'string' },
      properties: { fixed: { type: 'boolean' } },
      required: ['required.extra'],
      minProperties: 2,
      maxProperties: 3,
    },
    { fixed: true, 'required.extra': 'keep', optional: 'remove' },
    { confirmation: { delete: 'always' } },
  );
  expect(editor.canRename('required.extra')).toBe(false);
  expect(editor.canDelete('required.extra')).toBe(false);
  editor.newPropertyName.value = 'overflow';
  expect(editor.addPropertyDisabled.value).toBe(true);

  editor.requestDelete('optional');
  expect(editor.deleteOpen.value).toBe(true);
  control.data = { ...control.data, optional: 'external' };
  editor.confirmDelete();
  expect(control.data.optional).toBe('external');
  await nextTick();

  editor.requestDelete('optional');
  control.readonly = true;
  editor.confirmDelete();
  expect(control.data.optional).toBe('external');
  await nextTick();
  control.readonly = false;
  editor.requestDelete('optional');
  editor.confirmDelete();
  expect(control.data).toEqual({ fixed: true, 'required.extra': 'keep' });

  control.data = { fixed: true, optional: 'counted' };
  expect(editor.canDelete('optional')).toBe(false);
});

it('reveals an added key on the right page and supports the configured empty key', async () => {
  const { editor, control } = setup(
    { type: 'object', additionalProperties: { type: 'string' } },
    { alpha: 'a', beta: 'b' },
    {
      allowEmptyPropertyNames: true,
      additionalProperties: { pagination: { pageSize: 1, pageSizeOptions: [1, 2] } },
    },
  );
  expect(editor.items.value.map(({ name }) => name)).toEqual(['alpha']);
  expect(editor.addPropertyDisabled.value).toBe(false);
  editor.addProperty();
  await nextTick();
  expect(editor.page.value).toBe(2);
  expect(editor.items.value.map(({ name }) => name)).toEqual(['']);
  expect(control.data['']).toBe('');
  await editor.changePageSize(2);
  expect(editor.page.value).toBe(1);
  await editor.goToPage(0);
  expect(editor.items.value.map(({ name }) => name)).toEqual(['alpha', 'beta']);
});

it('routes native and host errors to the pages for their exact own property names', async () => {
  const schema: JsonSchema = { type: 'object', additionalProperties: true };
  const { core, editor } = setup(
    schema,
    { first: 0, 'a.b/~': {}, '': 2, other: 3 },
    {
      additionalProperties: { pagination: { pageSize: 1 } },
    },
  );
  const error = (instancePath: string, params: object = {}): ErrorObject => ({
    keyword: 'test',
    schemaPath: '#',
    instancePath,
    params,
  });
  core.errors = [
    error('/labels/a.b~1~0/nested'),
    error('/labels/a.b~1~0/other'),
    error('/different/other'),
    error('/labels', { missingProperty: 'absent' }),
  ];
  core.additionalErrors = [error('/labels/', {})];
  expect(editor.issues.value).toEqual([
    { page: 1, name: 'a.b/~', count: 2 },
    { page: 2, name: '', count: 1 },
  ]);
  await editor.revealIssue('a.b/~');
  expect(editor.items.value.map(({ name }) => name)).toEqual(['a.b/~']);
  expect(editor.issues.value).toEqual([{ page: 2, name: '', count: 1 }]);

  core.validationMode = 'ValidateAndHide';
  await editor.goToPage(0);
  expect(editor.issues.value).toEqual([{ page: 2, name: '', count: 1 }]);
  core.additionalErrors = [error('/labels', { propertyName: 'other' })];
  expect(editor.issues.value).toEqual([{ page: 3, name: 'other', count: 1 }]);
});

it('hides all navigation when local pagination is disabled', async () => {
  const { editor } = setup(
    { type: 'object', additionalProperties: { type: 'string' } },
    Object.fromEntries(Array.from({ length: 7 }, (_, index) => [`key${index}`, 'value'])),
    { additionalProperties: { pagination: false } },
  );
  expect(editor.pageCount.value).toBe(1);
  expect(editor.items.value).toHaveLength(7);
  expect(editor.pageSizes.value).toEqual([]);
  await editor.goToPage(1);
  expect(editor.page.value).toBe(0);
});
