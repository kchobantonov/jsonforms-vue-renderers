// @vitest-environment jsdom

import { flushPromises, mount } from '@vue/test-utils';
import {
  rankWith,
  uiTypeIs,
  type ControlElement,
  type JsonSchema,
  type UpdateAction,
} from '@jsonforms/core';
import { JsonForms, rendererProps, type RendererProps } from '@jsonforms/vue';
import { expect, it } from 'vitest';
import { defineComponent, h, markRaw, nextTick, reactive, ref, watch } from 'vue';
import {
  oneOfDropdownTester,
  useOneOfSelection,
  usePendingEdits,
} from '@chobantonov/jsonforms-vue-renderer-common';
import CombinatorBranch from '../src/components/CombinatorBranch.vue';

const Harness = defineComponent({
  props: rendererProps<ControlElement>(),
  setup(props) {
    const selector = ref<HTMLSelectElement>();
    const state = useOneOfSelection(props as RendererProps<ControlElement>, () => {
      void nextTick(() => selector.value?.focus());
    });
    return () =>
      h('div', [
        h(
          'select',
          {
            ref: selector,
            value: state.value.value ?? '',
            onChange: (event: Event) =>
              state.selectValue((event.target as HTMLSelectElement).value),
          },
          [
            h('option', { value: '' }),
            ...state.options.value.map(({ value, label }) => h('option', { value }, label)),
          ],
        ),
        state.showClear.value &&
          h('button', {
            'aria-label': 'Clear value',
            onClick: () => state.requestChange(null),
          }),
        state.branch.value && h(CombinatorBranch, state.branch.value),
        state.pending.value &&
          h('dialog', [
            state.confirmation.value.title,
            h('button', { onClick: state.confirm }, 'Confirm'),
          ]),
      ]);
  },
});

const branch = (kind: string) =>
  ({
    type: 'object',
    title: kind,
    properties: { kind: { type: 'string', const: kind, default: kind } },
    required: ['kind'],
  }) satisfies JsonSchema;

it.each([
  { index: 1, replace: false, expected: { kind: 'Phone' } },
  { index: 1, replace: true, expected: { kind: 'Email', note: 'Host replacement' } },
  { index: null, replace: true, expected: { kind: 'Email', note: 'Host replacement' } },
])(
  'guards branch $index after draft settlement (host replacement: $replace)',
  async ({ index, replace, expected }) => {
    const schema = { oneOf: [branch('Email'), branch('Phone')] };
    const uischema: ControlElement = {
      type: 'Control',
      scope: '#',
      options: { confirmation: { branchChange: 'never' } },
    };
    const form = reactive({
      core: { schema, uischema, data: { kind: 'Email', note: 'Before' } },
      i18n: { translate: (_key: string, fallback?: string) => fallback },
    });
    const queued = ref(true);
    let selection!: ReturnType<typeof useOneOfSelection>;
    const wrapper = mount(
      defineComponent({
        props: rendererProps<ControlElement>(),
        setup(props) {
          selection = useOneOfSelection(props, () => {});
          usePendingEdits().register({
            isPending: () => queued.value,
            cancel: () => {},
            flush() {
              queued.value = false;
              form.core.data = { kind: 'Email', note: 'Flushed draft' };
            },
          });
          if (replace) {
            watch(
              () => form.core.data?.note,
              (note) => {
                if (note === 'Flushed draft')
                  form.core.data = { kind: 'Email', note: 'Host replacement' };
              },
              { flush: 'post' },
            );
          }
          return () => null;
        },
      }),
      {
        props: { schema, uischema, path: '' },
        global: {
          provide: {
            jsonforms: form,
            dispatch: (action: UpdateAction) => (form.core.data = action.updater(form.core.data)),
          },
        },
      },
    );
    try {
      await selection.requestChange(index);
      expect(form.core.data).toEqual(expected);
      expect(selection.pending.value).toBeUndefined();
    } finally {
      wrapper.unmount();
    }
  },
);

it('leaves an absent branch unselected until explicitly chosen and blocks clear during an unresolved edit', async () => {
  const blocked = ref(false);
  const Detail = defineComponent({
    setup() {
      usePendingEdits().register({ isBlocked: () => blocked.value, cancel: () => {} });
      return () => h('div', { 'data-active-detail': '' });
    },
  });
  const view = mount(JsonForms, {
    attachTo: document.body,
    props: {
      schema: {
        type: 'object',
        properties: { contact: { oneOf: [branch('Email'), branch('Phone')] } },
      },
      uischema: { type: 'Control', scope: '#/properties/contact' },
      data: {},
      renderers: markRaw([
        { tester: oneOfDropdownTester, renderer: Harness },
        { tester: rankWith(1, uiTypeIs('VerticalLayout')), renderer: Detail },
      ]),
    },
  });
  const changes = () => view.emitted<[{ data: unknown }]>('change') ?? [];
  try {
    await flushPromises();
    expect(view.get('select').element.value).toBe('');
    expect(view.find('[data-active-detail]').exists()).toBe(false);
    expect(changes().every(([event]) => Object.keys(event.data as object).length === 0)).toBe(true);
    await view.get('select').setValue('0');
    await flushPromises();
    expect(changes().at(-1)?.[0].data).toEqual({ contact: { kind: 'Email' } });
    expect(view.find('[data-active-detail]').exists()).toBe(true);

    const clear = () => view.get('button[aria-label="Clear value"]');
    blocked.value = true;
    await clear().trigger('click');
    await flushPromises();
    expect(view.find('dialog').exists()).toBe(false);
    expect(view.get('select').element.value).toBe('0');
    expect(changes().at(-1)?.[0].data).toEqual({ contact: { kind: 'Email' } });

    blocked.value = false;
    await clear().trigger('click');
    await flushPromises();
    expect(view.get('dialog').text()).toContain('Change selection?');
    await view.get('dialog button:last-child').trigger('click');
    await flushPromises();
    expect(changes().at(-1)?.[0].data).toEqual({});
    expect(view.get('select').element.value).toBe('');
    expect(view.find('[data-active-detail]').exists()).toBe(false);
    expect(document.activeElement).toBe(view.get('select').element);
  } finally {
    view.unmount();
  }
});
