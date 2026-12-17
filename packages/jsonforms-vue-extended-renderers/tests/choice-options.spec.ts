import { defaultJsonFormsI18nState, type JsonSchema } from '@jsonforms/core';
import behavior from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json';
import { expect, it, vi } from 'vitest';
import { createSSRApp, h, ref } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createAjv } from '../src/core/validate';
import ArrayChoiceFeedback from '../src/components/ArrayChoiceFeedback.vue';
import {
  isChipsChoiceArray,
  useCheckboxChoices,
  useMultiSelectChoices,
  stringEnumSuggestions,
  useChoiceOptions,
} from '@chobantonov/jsonforms-vue-renderer-common';

it('keeps host attributes on choice feedback when a required description is present', async () => {
  const app = createSSRApp({
    render: () =>
      h(ArrayChoiceFeedback, {
        id: 'feedback',
        requiredId: 'required',
        'data-host': 'feedback-list',
        entries: [
          {
            index: 0,
            value: 'old',
            label: 'Old',
            message: 'Unavailable',
            invalid: true,
            imported: true,
          },
        ],
      }),
  }).provide('jsonforms', { i18n: defaultJsonFormsI18nState });
  const html = await renderToString(app);
  expect(html).toMatch(/<span\b[^>]*id="required"[^>]*\bhidden\b[^>]*>Required field<\/span>/);
  expect(html).toMatch(/<ul\b[^>]*data-host="feedback-list"/);
});

it('extracts string alternatives only when the schema also offers free text', () => {
  expect(stringEnumSuggestions({ anyOf: [{ type: 'string', enum: ['Alpha'] }] })).toBeUndefined();
  expect(
    stringEnumSuggestions({ anyOf: [{ enum: ['Alpha'] }, { type: 'number' }] }),
  ).toBeUndefined();
  expect(
    stringEnumSuggestions({ anyOf: [{ type: 'string' }, { type: 'string', minLength: 2 }] }),
  ).toBeUndefined();
  expect(
    stringEnumSuggestions({
      anyOf: [{ type: 'string' }, { enum: ['Alpha', 0] }],
    }),
  ).toBeUndefined();
  expect(
    stringEnumSuggestions({ anyOf: [{ type: 'string', const: 'Only' }, { enum: ['Alpha'] }] }),
  ).toBeUndefined();
});

it('resolves local alternatives and keeps distinct suggestions in schema order', () => {
  const root: JsonSchema = {
    definitions: {
      suggestions: { enum: ['Alpha', 'Shared'] },
      other: { type: 'string', enum: ['Shared', 'Beta'] },
      free: { type: 'string', maxLength: 15 },
    },
  };
  const anyOf = ['suggestions', 'other', 'free'].map((key) => ({ $ref: '#/definitions/' + key }));
  expect(stringEnumSuggestions({ anyOf }, root)).toEqual(['Alpha', 'Shared', 'Beta']);
  expect(
    stringEnumSuggestions({ anyOf: [...anyOf, { $ref: '#/definitions/missing' }] }, root),
  ).toBeUndefined();
});

it('matches independently parsed JSON and keeps translated labels separate from choice identity', () => {
  const { input, expected } = behavior.find(({ id }) => id === 'port-choice-reload')!;
  const values = input.schema!.enum!;
  const target = ref({
    data: input.data,
    options: values.map((value) => ({ label: 'Same label', value })),
  });
  const change = vi.fn();
  const choice = useChoiceOptions(target, change);
  expect(choice.selected.value).toBe(String(expected.selectedChoiceIndex));
  target.value.data = JSON.parse(JSON.stringify(input.data));
  expect(choice.selected.value).toBe('0');
  choice.select('1');
  expect(change).toHaveBeenCalledWith(values[1]);
  target.value.data = [2, 1];
  expect(choice.selected.value).toBeUndefined();
});

it('distinguishes explicit null, false, zero, and empty text from clearing', () => {
  const target = ref<{ data: unknown; options: { label: string; value: unknown }[] }>({
    data: undefined,
    options: [null, false, 0, ''].map((value) => ({ label: String(value), value })),
  });
  const change = vi.fn();
  const choice = useChoiceOptions(target, change);
  expect(choice.selected.value).toBeUndefined();
  target.value.options.forEach(({ value }, index) => {
    target.value.data = value;
    expect(choice.selected.value).toBe(String(index));
    choice.select(String(index));
    expect(change).toHaveBeenLastCalledWith(value);
  });
  choice.select(undefined);
  expect(change).toHaveBeenLastCalledWith(undefined);
});

it('applies checkbox events to the latest array without discarding imported duplicates', () => {
  const target = ref({
    data: [{ id: 1 }, { id: 1 }, 'imported'] as unknown[],
    options: [
      { label: 'First', value: { id: 1 } },
      { label: 'Zero', value: 0 },
    ],
    label: 'Choices',
    enabled: true,
    readonly: false,
    errors: '',
    schema: { minItems: 2, maxItems: 3 },
    uischema: { type: 'Control' },
  });
  const change = vi.fn((data: unknown[]) => {
    target.value.data = data;
  });
  const choices = useCheckboxChoices(target, ref({ restrict: true }), change);
  choices.toggle(0, true);
  choices.toggle({ id: 1 }, true);
  expect(change).not.toHaveBeenCalled();
  choices.toggle({ id: 1 }, false);
  expect(target.value.data).toEqual([{ id: 1 }, 'imported']);
  choices.toggle({ id: 1 }, false);
  expect(change).toHaveBeenCalledTimes(1);
  target.value.data = ['imported', false];
  choices.toggle({ id: 1 }, false);
  choices.toggle('not an offered choice', true);
  expect(change).toHaveBeenCalledTimes(1);
  choices.toggle(0, true);
  expect(target.value.data).toEqual(['imported', false, 0]);
  choices.removeImported(0, false);
  choices.removeImported(2, 0);
  expect(target.value.data).toEqual(['imported', false, 0]);
  choices.removeImported(0, 'imported');
  expect(target.value.data).toEqual([false, 0]);
});

it('preserves order and individual duplicate occurrences in multi-select batches', () => {
  const target = ref({
    data: ['unknown', 1, 'unknown', '1'] as unknown[],
    options: [
      { label: 'Numeric one', value: 1 },
      { label: 'String one', value: '1' },
      { label: 'False', value: false },
    ],
    label: 'Choices',
    enabled: true,
    readonly: false,
    errors: '',
    schema: { minItems: 2, maxItems: 4 },
    uischema: { type: 'Control' },
  });
  const change = vi.fn((data: unknown[]) => {
    target.value.data = data;
  });
  const model = useMultiSelectChoices(target, ref({ restrict: true }), change);
  const [first, numeric, duplicate, string] = model.selected.value;
  const falseId = model.options.value.find(({ label }) => label === 'False')!.value;
  model.update([string, duplicate, numeric, first]);
  model.update([first, numeric, duplicate, string, falseId]);
  model.update(['stale identifier']);
  expect(change).not.toHaveBeenCalled();

  model.update([string, first, numeric, falseId]);
  expect(target.value.data).toEqual(['unknown', 1, '1', false]);
  model.remove(duplicate);
  expect(change).toHaveBeenCalledTimes(1);

  model.update([first, numeric]);
  expect(target.value.data).toEqual(['unknown', 1]);
  model.remove(first);
  model.update([]);
  target.value.readonly = true;
  model.update([first, numeric, falseId]);
  expect(change).toHaveBeenCalledTimes(2);
});

it.each([useCheckboxChoices, useMultiSelectChoices])(
  'clears once only when the empty array is permitted',
  (useChoices) => {
    const original: unknown[] = ['known', 'imported', 'imported'];
    const target = ref({
      data: original,
      options: [{ label: 'Known', value: 'known' }],
      label: 'Choices',
      enabled: true,
      readonly: false,
      errors: '',
      schema: { minItems: 1 },
      uischema: { type: 'Control' },
    });
    const options = ref({ restrict: true, clearable: true });
    const change = vi.fn((values: unknown[]) => {
      target.value.data = values;
    });
    const model = useChoices(target, options, change);

    expect(model.canClear.value).toBe(false);
    model.clear();
    options.value.restrict = false;
    options.value.clearable = false;
    expect(model.canClear.value).toBe(false);
    model.clear();
    options.value.clearable = true;
    target.value.readonly = true;
    model.clear();
    target.value.readonly = false;
    target.value.enabled = false;
    model.clear();
    expect(change).not.toHaveBeenCalled();
    expect(target.value.data).toEqual(original);

    target.value.enabled = true;
    expect(model.canClear.value).toBe(true);
    model.clear();
    expect(target.value.data).toEqual([]);
    expect(model.canClear.value).toBe(false);
    model.clear();
    expect(change).toHaveBeenCalledExactlyOnceWith([]);
  },
);

it('dispatches chips for string choices and leaves heterogeneous arrays to their usual editor', () => {
  const ui = { type: 'Control', scope: '#', options: { variant: 'chips' } };
  const accepts = (items: JsonSchema) => {
    const schema: JsonSchema = { type: 'array', items };
    return isChipsChoiceArray(ui, schema, { rootSchema: schema, config: {} });
  };
  expect(accepts({ type: 'string' })).toBe(true);
  expect(accepts({ oneOf: [{ const: 'eng' }, { const: 'ops' }] })).toBe(true);
  expect(accepts({ oneOf: [{ const: 'eng' }, { const: 1 }] })).toBe(false);
  expect(accepts({ type: ['string', 'number'] })).toBe(false);
});

it('rechecks the final multi-select value when one event removes and adds choices', () => {
  const target = ref({
    data: ['Email'],
    options: ['Email', 'Inbox', 'SMS'].map((value) => ({ label: value, value })),
    label: 'Channels',
    enabled: true,
    readonly: false,
    errors: '',
    schema: { contains: { enum: ['Email', 'Inbox'] } },
    uischema: { type: 'Control' },
  });
  const change = vi.fn();
  const app = createSSRApp({}).provide('jsonforms', { core: { ajv: createAjv() } });
  const model = app.runWithContext(() =>
    useMultiSelectChoices(target, ref({ restrict: true }), change),
  );
  model.update(['choice-2']);
  expect(change).not.toHaveBeenCalled();
  model.update(['choice-1']);
  expect(change).toHaveBeenCalledExactlyOnceWith(['Inbox']);
});
