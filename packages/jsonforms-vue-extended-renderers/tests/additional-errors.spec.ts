// @vitest-environment jsdom
import type { ControlElement, JsonSchema } from '@jsonforms/core';
import { isStringControl, rankWith, uiTypeIs } from '@jsonforms/core';
import { JsonForms, useJsonForms, type JsonFormsChangeEvent } from '@jsonforms/vue';
import { flushPromises, mount } from '@vue/test-utils';
import type { ErrorObject } from 'ajv';
import { defineComponent, h, markRaw, ref } from 'vue';
import { expect, it } from 'vitest';
import { scalarCompositionRendererEntry } from '../src/renderers/ScalarCompositionRenderer.entry';
import {
  provideAdditionalErrors,
  provideDraftAdditionalErrors,
  useOwnedAdditionalErrors,
} from '@chobantonov/jsonforms-vue-renderer-common';

const error = (keyword: string): ErrorObject => ({
  instancePath: '',
  schemaPath: '',
  keyword,
  params: {},
  message: keyword,
});

it('keeps editor-owned errors connected through a scalar presentation', async () => {
  const events: JsonFormsChangeEvent[] = [];
  const Editor = defineComponent(() => {
    useOwnedAdditionalErrors(ref([error('editor')]));
    return () => h('input');
  });
  const Host = defineComponent(() => {
    const { additionalErrors, wrapMiddleware, withAdditionalErrors } = provideAdditionalErrors(
      () => [error('host')],
    );
    const middleware = wrapMiddleware();
    return () =>
      h(JsonForms, {
        schema: { type: 'string', allOf: [{ minLength: 2 }] },
        uischema: { type: 'Control', scope: '#' },
        data: 'unchanged',
        renderers: markRaw([
          scalarCompositionRendererEntry,
          { tester: rankWith(2, isStringControl), renderer: Editor },
        ]),
        middleware,
        additionalErrors: additionalErrors.value,
        onChange: (event: JsonFormsChangeEvent) => events.push(withAdditionalErrors(event)),
      });
  });
  const view = mount(Host);
  try {
    await flushPromises();
    expect(view.findAll('input')).toHaveLength(1);
    expect(events.at(-1)?.errors.map(({ keyword }) => keyword)).toEqual(['host', 'editor']);
    expect(events.at(-1)?.data).toBe('unchanged');
  } finally {
    view.unmount();
  }
});

it('combines host and editor errors, preserves other owners, and isolates nested forms', async () => {
  const schema: JsonSchema = { type: 'string' };
  const uischema: ControlElement = { type: 'Control', scope: '#' };
  const hostErrors = ref([error('host')]);
  const editErrors = ref<ErrorObject[]>([]);
  const checking = ref(false);
  const showFirst = ref(true);
  const events: JsonFormsChangeEvent[] = [];
  let isPending!: () => boolean;

  const publisher = (errors: typeof editErrors, pending?: typeof checking) =>
    defineComponent(() => {
      useOwnedAdditionalErrors(errors, pending);
      return () => h('span');
    });

  const first = publisher(editErrors, checking);
  const second = publisher(ref([error('second')]));
  const independent = publisher(ref([error('nested')]), ref(true));
  const nestedDraft = defineComponent(() => {
    const { additionalErrors } = provideDraftAdditionalErrors(useJsonForms());
    return () => h('output', additionalErrors.value.map(({ keyword }) => keyword).join());
  });
  const nestedRegistry = markRaw([
    {
      tester: rankWith(99, uiTypeIs('Control')),
      renderer: defineComponent(() => () => [h(independent), h(nestedDraft)]),
    },
  ]);
  const renderers = markRaw([
    {
      tester: rankWith(99, uiTypeIs('Control')),
      renderer: defineComponent(() => () => [
        showFirst.value ? h(first) : null,
        h(second),
        h(JsonForms, {
          schema,
          uischema,
          data: 'nested value',
          renderers: nestedRegistry,
          additionalErrors: [error('nestedHost')],
        }),
      ]),
    },
  ]);
  const host = defineComponent(() => {
    const { additionalErrors, pendingValidation, wrapMiddleware, withAdditionalErrors } =
      provideAdditionalErrors(() => hostErrors.value);
    isPending = () => pendingValidation.value;
    const middleware = wrapMiddleware();
    return () =>
      h(JsonForms, {
        schema,
        uischema,
        data: 'unchanged value',
        renderers,
        middleware,
        additionalErrors: additionalErrors.value,
        onChange: (event: JsonFormsChangeEvent) => events.push(withAdditionalErrors(event)),
      });
  });

  const view = mount(host);
  try {
    const keys = () => events.at(-1)?.errors.map(({ keyword }) => keyword);
    await flushPromises();
    expect(keys()).toEqual(['host', 'second']);
    expect(view.get('output').text()).toBe('nestedHost');
    expect(isPending()).toBe(false);
    checking.value = true;
    await flushPromises();
    expect(isPending()).toBe(true);
    editErrors.value = [error('first')];
    await flushPromises();
    expect(keys()).toEqual(['host', 'second', 'first']);
    expect(events.at(-1)?.data).toBe('unchanged value');
    showFirst.value = false;
    await flushPromises();
    expect(keys()).toEqual(['host', 'second']);
    expect(isPending()).toBe(false);
    hostErrors.value = [error('newHostError')];
    await flushPromises();
    expect(keys()).toEqual(['newHostError', 'second']);
    expect(view.get('output').text()).toBe('nestedHost');
  } finally {
    view.unmount();
  }
});
