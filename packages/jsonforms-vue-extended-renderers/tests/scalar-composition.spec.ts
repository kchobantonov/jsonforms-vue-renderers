// @vitest-environment jsdom

import { flushPromises, mount } from '@vue/test-utils';
import {
  createTranslator,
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
import { scalarCompositionSchema, scalarReferenceComposition } from '../src/util/scalarComposition';
import { scalarDisplayErrors, translateScalarError } from '../src/util/scalarCompositionErrors';
import {
  resolveClockPickerBounds,
  resolveDatePickerBounds,
  usePendingEdits,
} from '@chobantonov/jsonforms-vue-renderer-common';

it('keeps explicit keyword and message translations ahead of the composition fallback', () => {
  const stock = 'must match exactly one schema in oneOf';
  const error = {
    keyword: 'oneOf',
    instancePath: '/quantity',
    schemaPath: '#/properties/quantity/oneOf',
    params: { passingSchemas: [0, 1] },
    message: stock,
  };
  const context = { path: 'quantity', schema: {} };
  const summary = {
    'composition.multipleMatches': 'Composition fallback.',
  };
  const withCatalog = (messages: Record<string, string>) =>
    createTranslator((key) => messages[key]);

  expect(translateScalarError(error, withCatalog(summary), undefined, context)).toBe(
    'Composition fallback.',
  );
  expect(
    translateScalarError(error, withCatalog({ ...summary, [stock]: '' }), undefined, context),
  ).toBe('');
  expect(
    translateScalarError(
      error,
      withCatalog({ ...summary, 'error.oneOf': stock }),
      undefined,
      context,
    ),
  ).toBe(stock);
  expect(translateScalarError(error, withCatalog({}), undefined, context)).toBe(
    'Value matches more than one permitted alternative.',
  );
});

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
    default: 0,
  });
  expect(scalarCompositionSchema({ allOf: schema.allOf }, root)).toEqual({
    type: 'integer',
    minimum: 0,
    maximum: 6,
    default: 0,
  });
  expect(
    scalarCompositionSchema({ oneOf: [{ type: 'integer' }, { type: 'integer' }] }, root),
  ).toEqual({ type: 'integer' });
});

it('preserves conjunctive presentation annotations and skips alternative annotations', () => {
  const schema: JsonSchema = {
    type: 'string',
    title: 'Enclosing label',
    allOf: [
      {
        type: 'string',
        title: 'Branch label',
        description: 'Branch description',
        readOnly: true,
        default: 'first',
      } as JsonSchema,
      { default: 'second' },
    ],
    anyOf: [
      { maxLength: 8, examples: ['alternate'] },
      { minLength: 1, title: 'Alternative' },
    ],
  };
  expect(scalarCompositionSchema(schema, schema)).toEqual({
    type: 'string',
    title: 'Enclosing label',
    description: 'Branch description',
    readOnly: true,
    default: 'first',
  });
});

it('combines applicable reference siblings and omits ignored siblings from the numeric grid', () => {
  const root: JsonSchema = {
    definitions: { base: { type: 'integer', minimum: 0, multipleOf: 2 } },
    allOf: [{ $ref: '#/definitions/base', multipleOf: 3, maximum: 19 }],
  };
  expect(scalarCompositionSchema(root, root)).toMatchObject({
    type: 'integer',
    minimum: 0,
    maximum: 19,
    multipleOf: 6,
  });
  const legacy = scalarCompositionSchema(root, root, true);
  expect(legacy).toMatchObject({ type: 'integer', minimum: 0, multipleOf: 2 });
  expect(legacy?.maximum).toBeUndefined();
});

it('delegates to the ordinary branch renderer if the host ignores the only scalar type', async () => {
  const schema: JsonSchema = {
    definitions: { maximum: { maximum: 9 } },
    allOf: [{ $ref: '#/definitions/maximum', type: 'integer' }],
  };
  const ajv = createAjv();
  ajv.opts.ignoreKeywordsWithRef = true;
  const view = mount(JsonForms, {
    props: {
      data: 6,
      schema,
      ajv: markRaw(ajv),
      uischema: { type: 'Control', scope: '#' } as ControlElement,
      renderers: markRaw([
        scalarCompositionRendererEntry,
        {
          tester: rankWith(1, uiTypeIs('Control')),
          renderer: defineComponent(() => () => h('output', 'Ordinary branch editor')),
        },
      ]),
    },
  });
  try {
    await flushPromises();
    expect(view.get('output').text()).toBe('Ordinary branch editor');
  } finally {
    view.unmount();
  }
});

it('preserves scalar conjuncts from both the reference target and the enclosing schema', () => {
  const resolved: JsonSchema = {
    type: 'integer',
    default: 6,
    allOf: [{ minimum: 2, multipleOf: 2 }],
  };
  const authored: JsonSchema = {
    $ref: '#/definitions/quantity',
    definitions: { quantity: resolved },
    allOf: [{ maximum: 19, multipleOf: 3 }],
  };
  const source = scalarReferenceComposition(resolved, authored);
  expect(scalarCompositionSchema(source, authored)).toEqual({
    type: 'integer',
    default: 6,
    minimum: 2,
    maximum: 19,
    multipleOf: 6,
  });
  expect(scalarReferenceComposition(resolved, authored, true)).toBe(resolved);
});

it('combines direct reference bounds and keeps specialized finite choices', () => {
  const target: JsonSchema = { type: 'integer', minimum: 0, maximum: 30, multipleOf: 2 };
  const authored: JsonSchema = { $ref: '#/definitions/quantity', maximum: 19, multipleOf: 3 };
  const root: JsonSchema = { definitions: { quantity: target } };
  expect(scalarCompositionSchema(scalarReferenceComposition(target, authored), root)).toEqual({
    type: 'integer',
    minimum: 0,
    maximum: 19,
    multipleOf: 6,
  });
  const choice: JsonSchema = { type: 'integer', enum: [6, 12, 18] };
  expect(
    scalarCompositionSchema(scalarReferenceComposition(choice, authored), root),
  ).toBeUndefined();
});

it.each([
  { anyOf: [{ type: 'number' }, { type: 'string' }] },
  { allOf: [{ type: 'boolean' }, { type: 'integer' }] },
  { anyOf: [{ type: 'string' }, { type: 'string', format: 'date' }] },
  { type: 'string', oneOf: [{ const: 'a' }, { const: 'b' }] },
  { type: 'integer', allOf: [{ $ref: 'https://example.com/missing' }] },
  { type: 'integer', allOf: [{ $ref: '#/definitions/recursive' }] },
  { type: 'integer', allOf: [{ $ref: '#/definitions/recursive', maximum: 12 }] },
  { type: 'integer', allOf: [{ $ref: '#/definitions/absent' }] },
] satisfies JsonSchema[])('keeps specialized or unresolved composition %j', (schema) => {
  expect(
    scalarCompositionSchema(schema, {
      definitions: { recursive: { allOf: [{ $ref: '#/definitions/recursive' }] } },
    }),
  ).toBeUndefined();
});

it('intersects and unions numeric types without narrowing valid alternatives', () => {
  const root: JsonSchema = {
    definitions: {
      whole: { allOf: [{ type: 'integer', maximum: 9 }, { minimum: 0 }] },
    },
  };
  const intersection: JsonSchema = {
    type: 'number',
    allOf: [{ $ref: '#/definitions/whole' }, { minimum: 2 }],
  };
  expect(scalarCompositionSchema(intersection, root)).toEqual({
    type: 'integer',
    minimum: 2,
    maximum: 9,
  });
  for (const keyword of ['anyOf', 'oneOf'] as const) {
    const alternatives: JsonSchema = {
      [keyword]: [
        { type: 'number', maximum: 1 },
        { type: 'integer', minimum: 10 },
      ],
    };
    expect(scalarCompositionSchema(alternatives, root)).toEqual({ type: 'number' });
  }
  const bounded: JsonSchema = {
    type: 'integer',
    anyOf: [{ type: 'number', maximum: 1 }, { minimum: 10 }],
  };
  expect(scalarCompositionSchema(bounded, root)).toEqual({ type: 'integer' });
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

it('keeps one temporal editor and intersects its live date bounds', () => {
  const date: JsonSchema = {
    allOf: [
      { type: 'string', format: 'date', formatMinimum: '2026-10-20' },
      { format: 'date', formatMinimum: { $data: '1/from' } },
      { format: 'date', formatExclusiveMaximum: '2026-10-24' },
    ] as JsonSchema['allOf'],
    anyOf: [
      { format: 'date', formatMaximum: '2026-10-21' },
      { format: 'date', formatMinimum: '2026-10-22' },
    ] as JsonSchema['anyOf'],
  };
  const projected = scalarCompositionSchema(date, date)!;
  expect(projected.format).toBe('date');
  const control = { schema: projected, path: 'booking.to' };
  expect(resolveDatePickerBounds(control, { booking: { from: '2026-10-19' } }, true)).toEqual({
    min: '2026-10-20',
    max: '2026-10-23',
  });
  expect(resolveDatePickerBounds(control, { booking: { from: '2026-10-22' } }, true).min).toBe(
    '2026-10-22',
  );
  expect(resolveDatePickerBounds(control, {}, false)).toEqual({});
});

it('projects time and date-time conjuncts at the native clock precision', () => {
  for (const [mode, lower, upper] of [
    ['time', '09:30:30Z', '09:32:00Z'],
    ['date-time', '2026-10-20T09:30:30Z', '2026-10-20T09:32:00Z'],
  ] as const) {
    const schema: JsonSchema = {
      type: 'string',
      format: mode,
      allOf: [
        { format: mode, formatMinimum: lower },
        { format: mode, formatExclusiveMaximum: upper },
      ] as JsonSchema['allOf'],
    };
    const projected = scalarCompositionSchema(schema, schema)!;
    const bounds = resolveClockPickerBounds({ schema: projected, path: '' }, {}, mode, false, true);
    expect(bounds.min).toBe(
      mode === 'time' ? (9 * 60 + 31) * 60_000 : Date.parse('2026-10-20T09:31:00Z'),
    );
    expect(bounds.min).toBe(bounds.max);
    expect(bounds.empty).toBe(false);
  }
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
      i18n: {
        locale: 'en',
        translateError: (error) => error.keyword,
        translate: createTranslator((key) =>
          key === 'composition.noMatch' ? 'Ignored fallback.' : undefined,
        ),
      },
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
    const customI18n = view.props('i18n');
    await view.setProps({ i18n: { locale: 'en', translate: customI18n?.translate } });
    expect(input.attributes('aria-description')).toContain('Ignored fallback.');
    await view.setProps({ i18n: customI18n });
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
