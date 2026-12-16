// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { defaultJsonFormsI18nState, type ControlElement, type JsonSchema } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { mount } from '@vue/test-utils';
import { defineComponent, nextTick, reactive, ref, watch } from 'vue';
import {
  cardBranchData,
  cardDiscardedData,
  cardDiscriminatorIndex,
  branchSwitchData,
  clearedBranchData,
  resolveCardChoices,
  useChoiceCards,
  useOneOfSelection,
  usePendingEdits,
} from '@chobantonov/jsonforms-vue-renderer-common';

it('matches structured choices by value, uses the first matching entry, and drops interactive content', () => {
  const schema: JsonSchema = { enum: [{ a: true, b: 1 }, false], oneOf: [{ const: 5 }] };
  const ui: ControlElement = {
    type: 'Control',
    scope: '#',
    options: {
      format: 'cards',
      choices: [
        {
          value: { b: 1, a: true },
          label: 'Object',
          content: { type: 'VerticalLayout', elements: [{ type: 'Control', scope: '#' }] },
        },
        { value: { a: true, b: 1 }, label: 'Duplicate' },
        { value: false, label: 'Off', selectedContent: { type: 'Label', text: 'Selected' } },
      ],
    },
  };
  const { choices, values, diagnostics } = resolveCardChoices(schema, ui, schema, '', []);
  expect(choices.map((choice) => choice.label)).toEqual(['Object', 'Off']);
  expect(choices[0].content).toBeUndefined();
  expect(choices[1].selectedContent).toMatchObject({ text: 'Selected' });
  expect(values).toEqual(schema.enum);
  expect(diagnostics.map(({ code }) => code)).toEqual(['choice.duplicateIdentifier']);
});

it('allows shared presentation nodes and falls back when a selected layout contains a cycle', () => {
  const label = { type: 'Label', text: 'Preview', options: { markup: 'markdown' } };
  const preview = { type: 'VerticalLayout', elements: [label, label] };
  const cyclic = { type: 'HorizontalLayout', elements: [] as unknown[] };
  cyclic.elements.push(cyclic);
  const schema = { enum: ['preview', 'selected-only'] };
  const ui: ControlElement = {
    type: 'Control',
    scope: '#',
    options: {
      choices: [
        { value: 'preview', content: preview, selectedContent: cyclic },
        { value: 'selected-only', selectedContent: preview },
      ],
    },
  };
  const { choices } = resolveCardChoices(schema, ui, schema, '', []);
  expect(choices[0].content).toBe(preview);
  expect(choices[0].selectedContent).toBeUndefined();
  expect(choices[1].content).toBe(preview);
  expect(choices[1].selectedContent).toBe(preview);
});

it('accepts only existing integer branch identifiers and resolves branch details', () => {
  const detail = { type: 'Control', scope: '#' };
  const schema: JsonSchema = { oneOf: [{ type: 'string' }, { type: 'number' }] };
  const ui: ControlElement = {
    type: 'Control',
    scope: '#',
    options: {
      choices: [
        { branch: 0, value: 'invalid' },
        { branch: '0' },
        { branch: 0.5 },
        { branch: -1 },
        { branch: 2 },
        { branch: 0, label: 'Text', detail },
      ],
    },
  };
  const { choices, diagnostics } = resolveCardChoices(schema, ui, schema, '', []);
  expect(choices[0]).toMatchObject({ label: 'Text', detail: { uischema: detail } });
  expect(choices[1].label).toBe('Option 2');
  expect(diagnostics.map(({ code }) => code)).toEqual(Array(5).fill('choice.invalidIdentifier'));
});

it.each([false, true])('settles the draft and respects host replacement (%s)', async (replace) => {
  const schema = { enum: [false, 1, 2] } as JsonSchema;
  const uischema: ControlElement = { type: 'Control', scope: '#', options: { format: 'cards' } };
  const form = reactive({
    core: { schema, uischema, data: false as boolean | number },
    i18n: { translate: (_key: string, fallback?: string) => fallback },
  });
  let controller!: ReturnType<typeof useChoiceCards>;
  const queued = ref(true);
  const wrapper = mount(
    defineComponent({
      props: rendererProps<ControlElement>(),
      setup(props) {
        controller = useChoiceCards(props, () => {});
        usePendingEdits().register({
          isPending: () => queued.value,
          cancel: () => {},
          flush: () => {
            queued.value = false;
            form.core.data = 2;
          },
        });
        if (replace) {
          watch(
            () => form.core.data,
            (value) => {
              if (value === 2) form.core.data = false;
            },
            { flush: 'post' },
          );
        }
        return () => null;
      },
    }),
    {
      props: { schema, uischema, path: '' },
      global: { provide: { jsonforms: form, dispatch: () => (form.core.data = 1) } },
    },
  );
  try {
    await controller.select(1);
    expect(form.core.data).toBe(replace ? false : 1);
  } finally {
    wrapper.unmount();
  }
});

it.each([
  ['cards', useChoiceCards],
  ['oneOf selector', useOneOfSelection],
] as const)(
  '%s cancels a confirmation when its row is replaced with the same branch data',
  async (name, useSelection) => {
    const contact = { kind: 'email', address: 'a@example.test' };
    const row = { name: 'Original', contact };
    const itemSchema: JsonSchema = {
      type: 'object',
      properties: {
        name: { type: 'string' },
        contact: {
          type: 'object',
          oneOf: [
            { properties: { kind: { const: 'email' }, address: { type: 'string' } } },
            { properties: { kind: { const: 'postal' }, street: { type: 'string' } } },
          ],
        },
      },
    };
    const schema: JsonSchema = {
      type: 'object',
      properties: { rows: { type: 'array', items: itemSchema } },
    };
    const uischema: ControlElement = {
      type: 'Control',
      scope: '#/properties/contact',
      options: name === 'cards' ? { format: 'cards' } : {},
    };
    const form = reactive({
      core: { schema, uischema, data: { rows: [row] } },
      i18n: defaultJsonFormsI18nState,
    });
    const dispatch = vi.fn();
    let controller!: ReturnType<typeof useSelection>;
    const wrapper = mount(
      defineComponent({
        props: rendererProps<ControlElement>(),
        setup(props) {
          controller = useSelection(props, () => {});
          return () => null;
        },
      }),
      {
        props: { schema: itemSchema, uischema, path: 'rows.0' },
        global: { provide: { jsonforms: form, dispatch } },
      },
    );
    const request = () =>
      'select' in controller ? controller.select(1) : controller.requestChange(1);
    try {
      await request();
      expect(controller.pending.value).toBeDefined();
      form.core.data = { rows: [row, { name: 'Neighbor', contact }] };
      await nextTick();
      expect(controller.pending.value).toBeDefined();
      form.core.data = { rows: [{ name: 'Replacement', contact }] };
      await nextTick();
      expect(controller.pending.value).toBeUndefined();
      controller.confirm();
      expect(dispatch).not.toHaveBeenCalled();
      await request();
      controller.confirm();
      expect(dispatch).toHaveBeenCalledOnce();
    } finally {
      wrapper.unmount();
    }
  },
);

it('preserves enclosing fields and excludes only valid discriminator values from complex confirmation', () => {
  const oneOf = [
    { properties: { kind: { const: 'email' }, address: { type: 'string' } } },
    { properties: { kind: { const: 'postal' }, street: { type: 'string' } } },
  ] satisfies JsonSchema[];
  const schema = { properties: { shared: { type: 'string' } }, oneOf } satisfies JsonSchema;
  const previous = { kind: 'email', address: 'a@example.com', shared: 'kept' };
  expect(cardDiscriminatorIndex(oneOf, { kind: 'email' })).toBe(0);
  expect(cardDiscriminatorIndex(oneOf, { kind: 'invalid' })).toBe(-1);
  expect(cardDiscardedData(previous, schema, oneOf, true)).toEqual({ address: 'a@example.com' });
  expect(cardDiscardedData({ kind: 'invalid' }, schema, oneOf, true)).toEqual({ kind: 'invalid' });
  expect(cardDiscardedData(previous, schema, oneOf)).toEqual({
    kind: 'email',
    address: 'a@example.com',
  });
  expect(cardBranchData(previous, { kind: 'postal', shared: 'default' }, schema)).toEqual({
    kind: 'postal',
    shared: 'kept',
  });
});

it('treats a discriminator declared on the enclosing object as branch-owned data', () => {
  const oneOf: JsonSchema[] = [
    { type: 'object', properties: { kind: { const: 'email' } } },
    { type: 'object', properties: { kind: { const: 'postal' } } },
  ];
  const schema: JsonSchema = {
    type: 'object',
    properties: { shared: { type: 'string' }, kind: { type: 'string' } },
    oneOf,
  };
  const previous = { kind: 'email', shared: 'kept' };
  expect(branchSwitchData(previous, schema, schema, oneOf, 1)).toEqual({
    kind: 'postal',
    shared: 'kept',
  });
  expect(cardDiscardedData(previous, schema, oneOf)).toEqual({ kind: 'email' });
  expect(cardDiscardedData(previous, schema, oneOf, true)).toEqual({});
  expect(cardDiscardedData({ ...previous, kind: 'invalid' }, schema, oneOf, true)).toEqual({
    kind: 'invalid',
  });
  expect(clearedBranchData(previous, schema, oneOf, '', previous)).toEqual({ shared: 'kept' });
});
