// @vitest-environment jsdom

import { flushPromises, mount } from '@vue/test-utils';
import {
  isIntegerControl,
  rankWith,
  uiTypeIs,
  type ControlElement,
  type JsonSchema,
} from '@jsonforms/core';
import { DispatchRenderer, JsonForms, rendererProps, useJsonFormsControl } from '@jsonforms/vue';
import { expect, it } from 'vitest';
import { defineComponent, h, markRaw, ref } from 'vue';
import { createAjv } from '../src/core/validate';
import { scalarCompositionRendererEntry } from '../src/renderers/ScalarCompositionRenderer.entry';
import { scalarCompositionSchema } from '../src/util/scalarComposition';
import { scalarDisplayErrors } from '../src/util/scalarCompositionErrors';
import { usePendingEdits } from '@chobantonov/jsonforms-vue-renderer-common';

it('keeps only enclosing bounds for alternatives and retains a referenced allOf minimum', () => {
  const root: JsonSchema = {
    definitions: { nonNegative: { type: 'integer', minimum: 0, maximum: 8 } },
  };
  const schema: JsonSchema = {
    allOf: [{ $ref: '#/definitions/nonNegative' }, { default: 0 }, { maximum: 6 }],
    anyOf: [{ maximum: 1 }, { minimum: 4 }],
  };
  // An intersection establishes the type even when its alternatives omit it.
  expect(scalarCompositionSchema(schema, root)).toEqual({
    type: 'integer',
    minimum: 0,
    maximum: 6,
  });
  expect(scalarCompositionSchema({ allOf: schema.allOf }, root)).toEqual({
    type: 'integer',
    minimum: 0,
    maximum: 6,
  });
  expect(
    scalarCompositionSchema({ oneOf: [{ type: 'integer' }, { type: 'integer' }] }, root),
  ).toEqual({ type: 'integer' });
});

it.each([
  { anyOf: [{ type: 'number' }, { type: 'integer' }] },
  { anyOf: [{ type: 'string' }, { type: 'string', format: 'date' }] },
  { type: 'string', oneOf: [{ const: 'a' }, { const: 'b' }] },
  { type: 'integer', allOf: [{ $ref: 'https://example.com/missing' }] },
  { type: 'integer', allOf: [{ $ref: '#/definitions/recursive' }] },
  { type: 'integer', allOf: [{ $ref: '#/definitions/absent' }] },
] satisfies JsonSchema[])('keeps specialized or unresolved composition %j', (schema) => {
  expect(
    scalarCompositionSchema(schema, {
      definitions: { recursive: { allOf: [{ $ref: '#/definitions/recursive' }] } },
    }),
  ).toBeUndefined();
});

it('keeps authored presentations and does not move draft-04 exclusivity to another bound', () => {
  const schema: JsonSchema = {
    type: 'integer',
    minimum: 5,
    exclusiveMinimum: true,
    allOf: [{ minimum: 10 }],
  };
  expect(scalarCompositionSchema(schema, schema)).toEqual({
    type: 'integer',
    minimum: 10,
  });
  const rank = (options: ControlElement['options']) =>
    scalarCompositionRendererEntry.tester(
      { type: 'Control', scope: '#', options } as ControlElement,
      schema,
      { rootSchema: schema, config: {} },
    );
  expect(rank(undefined)).toBe(6);
  expect(rank({ format: 'tabs' })).toBe(-1);
  expect(rank({ detail: { type: 'Control', scope: '#' } })).toBe(-1);
});

it('intersects numeric limits and decimal steps without importing alternative constraints', () => {
  const schema: JsonSchema = {
    type: 'number',
    minimum: 1,
    maximum: 10,
    multipleOf: 0.2,
    allOf: [
      { minimum: 2, maximum: 8 },
      { exclusiveMinimum: 2, exclusiveMaximum: 7, multipleOf: 0.3 },
    ],
    oneOf: [{ multipleOf: 5 }, { multipleOf: 7 }],
  };
  expect(scalarCompositionSchema(schema, schema)).toEqual({
    type: 'number',
    minimum: 2,
    exclusiveMinimum: 2,
    maximum: 7,
    exclusiveMaximum: 7,
    multipleOf: 0.6,
  });
  expect(schema.allOf).toHaveLength(2);
  expect(schema.oneOf).toHaveLength(2);
});

it('hides referenced alternative failures without hiding the enclosing error', () => {
  const policy: JsonSchema = {
    type: 'integer',
    minimum: 16,
    anyOf: [{ $ref: '#/definitions/lower' }, { $ref: '#/definitions/upper' }],
  };
  const schema: JsonSchema = {
    type: 'object',
    properties: { count: policy },
    definitions: { lower: { maximum: 10 }, upper: { minimum: 20 } },
  };
  const validate = createAjv().compile(schema);
  expect(validate({ count: 15 })).toBe(false);
  const errors = validate.errors ?? [];
  expect(errors.some(({ schemaPath }) => schemaPath === '#/definitions/lower/maximum')).toBe(true);
  const shown = scalarDisplayErrors(errors, 'count', policy, schema);
  expect(shown.map(({ keyword }) => keyword).sort()).toEqual(['anyOf', 'minimum']);
  expect(errors).toHaveLength(4);
});

it('shares pending edits and projects feedback while keeping the original value path and change errors', async () => {
  const scope = '#/properties/contact/properties/count';
  const uischema: ControlElement = { type: 'Control', scope, label: 'Number of people' };
  const schema: JsonSchema = {
    type: 'object',
    properties: {
      contact: {
        type: 'object',
        required: ['count'],
        properties: {
          count: {
            type: 'integer',
            minimum: 16,
            anyOf: [{ maximum: 10 }, { minimum: 20 }],
          },
        },
      },
    },
  };
  const queued = ref(false);
  let resolveEdits!: () => Promise<boolean>;
  const Layout = defineComponent({
    props: rendererProps(),
    setup(props) {
      const pending = usePendingEdits();
      resolveEdits = pending.resolve;
      return () =>
        h('div', { 'data-pending': String(pending.pending.value) }, [
          h(DispatchRenderer, { ...props, uischema }),
        ]);
    },
  });
  const Editor = defineComponent({
    props: rendererProps<ControlElement>(),
    setup(props) {
      const { control, handleChange } = useJsonFormsControl(props);
      usePendingEdits().register({
        isPending: () => queued.value,
        flush: () => {
          queued.value = false;
        },
        cancel: () => {},
      });
      return () =>
        h('input', {
          'aria-label': control.value.label,
          'aria-required': control.value.required,
          'aria-description': control.value.errors,
          value: control.value.data,
          min: control.value.schema.minimum,
          max: control.value.schema.maximum,
          onChange: (event: Event) =>
            handleChange(control.value.path, Number((event.target as HTMLInputElement).value)),
        });
    },
  });
  const view = mount(JsonForms, {
    props: {
      schema,
      uischema: { type: 'VerticalLayout', elements: [uischema] },
      data: { contact: { count: 15 } },
      i18n: { locale: 'en', translateError: (error) => error.keyword },
      renderers: markRaw([
        scalarCompositionRendererEntry,
        { tester: rankWith(2, uiTypeIs('VerticalLayout')), renderer: Layout },
        { tester: rankWith(2, isIntegerControl), renderer: Editor },
      ]),
    },
  });
  try {
    await flushPromises();
    const input = view.get('input');
    expect(input.attributes('aria-label')).toBe('Number of people');
    expect(input.attributes('aria-required')).toBe('true');
    expect(input.attributes('min')).toBe('16');
    expect(input.attributes('max')).toBeUndefined();
    expect(input.attributes('aria-description')?.split('\n').sort()).toEqual(['anyOf', 'minimum']);
    queued.value = true;
    await flushPromises();
    expect(view.get('[data-pending]').attributes('data-pending')).toBe('true');
    expect(await resolveEdits()).toBe(true);
    expect(view.get('[data-pending]').attributes('data-pending')).toBe('false');
    const initial = view.emitted<[{ errors: { keyword: string }[] }]>('change')?.at(-1)?.[0];
    expect(initial?.errors.map(({ keyword }) => keyword).sort()).toEqual([
      'anyOf',
      'maximum',
      'minimum',
      'minimum',
    ]);
    await view.setProps({ validationMode: 'ValidateAndHide' });
    expect(input.attributes('aria-description')).toBe('');
    await view.setProps({
      additionalErrors: [
        {
          keyword: 'external',
          instancePath: '/contact/count',
          schemaPath: '#/external',
          params: {},
        },
      ],
    });
    expect(input.attributes('aria-description')).toBe('external');
    await input.setValue('25');
    await flushPromises();
    expect(view.emitted<[{ data: unknown }]>('change')?.at(-1)?.[0].data).toEqual({
      contact: { count: 25 },
    });
  } finally {
    view.unmount();
  }
});
