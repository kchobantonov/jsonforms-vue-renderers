import type { ControlElement, JsonSchema, JsonSchema7 } from '@jsonforms/core';
import { DispatchCell, JsonForms } from '@jsonforms/vue';
import { IsDynamicPropertyContext, vuetifyRenderers } from '@jsonforms/vue-vuetify';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h, markRaw } from 'vue';
import { createVuetify } from 'vuetify';
import { expect, it, vi } from 'vitest';
import {
  mixedNumericIntentTests,
  numericDispatcherTests,
  numericTableTests,
  pendingTableDeletionTest,
} from '../../jsonforms-vue-extended-renderers/tests/support/numericDispatcher';
import { vuetifyExtendedCells } from '../src/cells';
import { vuetifyControlOverrides } from '../src/overrides';
import MixedTypeSelect from '../src/overrides/MixedTypeSelect.vue';
import { rankWith, uiTypeIs } from '@jsonforms/core';

numericDispatcherTests(
  [...vuetifyRenderers, ...vuetifyControlOverrides],
  IsDynamicPropertyContext,
  [createVuetify()],
);

it('aligns the native Vuetify slider to the schema multiples', async () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  const schema: JsonSchema = {
    type: 'integer',
    minimum: 1,
    maximum: 10,
    multipleOf: 2,
    default: 2,
  };
  const uischema: ControlElement = { type: 'Control', scope: '#', options: { slider: true } };
  const view = mount(JsonForms, {
    props: {
      schema,
      uischema,
      data: 2,
      renderers: markRaw([...vuetifyRenderers, ...vuetifyControlOverrides]),
    },
    global: { plugins: [createVuetify()] },
  });
  try {
    await flushPromises();
    const slider = view.get('[role="slider"]');
    expect(slider.attributes('aria-valuemin')).toBe('2');
    expect(slider.attributes('aria-valuenow')).toBe('2');
    await slider.trigger('keydown', { key: 'ArrowRight' });
    await flushPromises();
    expect(view.emitted('change')).toContainEqual([{ data: 4, errors: [] }]);
    expect(view.find('[aria-label="Increase value"]').exists()).toBe(false);
  } finally {
    view.unmount();
    vi.unstubAllGlobals();
  }
});

numericTableTests([...vuetifyRenderers, ...vuetifyControlOverrides], vuetifyExtendedCells, [
  createVuetify(),
]);

mixedNumericIntentTests(
  [...vuetifyRenderers, ...vuetifyControlOverrides],
  (view, type) => view.getComponent(MixedTypeSelect).vm.$emit('update:modelValue', type),
  [createVuetify()],
);

it('uses the same numeric policy when Vuetify dispatches a cell directly', async () => {
  const cellSchema: JsonSchema7 = { type: 'integer' };
  const cellUi: ControlElement = { type: 'Control', scope: '#' };
  const cellHost = defineComponent({
    inheritAttrs: false,
    setup: () => () => h(DispatchCell, { schema: cellSchema, uischema: cellUi, path: 'quantity' }),
  });
  const view = mount(JsonForms, {
    props: {
      schema: { type: 'object', properties: { quantity: cellSchema } },
      uischema: { type: 'Control', scope: '#/properties/quantity' },
      data: { quantity: 3 },
      renderers: markRaw([{ tester: rankWith(50, uiTypeIs('Control')), renderer: cellHost }]),
      cells: markRaw(vuetifyExtendedCells),
    },
    global: { plugins: [createVuetify()] },
    attachTo: document.body,
  });
  try {
    await flushPromises();
    const input = view.get('input');
    await input.setValue('1.9');
    await flushPromises();
    expect(view.find('[aria-label="Validation error: Enter a whole number."]').exists()).toBe(true);
    expect(view.emitted('change')?.at(-1)?.[0]).toMatchObject({ data: { quantity: 3 } });
  } finally {
    view.unmount();
  }
});

pendingTableDeletionTest([...vuetifyRenderers, ...vuetifyControlOverrides], vuetifyExtendedCells, [
  createVuetify(),
]);
