import { JsonForms } from '@jsonforms/vue';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { markRaw, nextTick } from 'vue';
import { primeVueCells, primeVueRenderers } from '../../../src/renderers';

const schema = {
  type: ['string', 'object', 'array'],
  properties: { name: { type: 'string' } },
  items: { type: 'string' },
};

describe('MixedRenderer', () => {
  it('opens the complex panel whenever an object or array is selected', async () => {
    const wrapper = mount(JsonForms, {
      props: {
        data: 'primitive',
        schema,
        uischema: { type: 'Control', scope: '#' },
        renderers: markRaw(primeVueRenderers),
        cells: markRaw(primeVueCells),
      },
      attachTo: document.body,
    });

    const selectType = async (type: 'object' | 'array') => {
      const select = wrapper.get('select');
      const option = select
        .findAll('option')
        .find((entry) => entry.text().toLowerCase().includes(type));
      expect(option).toBeDefined();
      await select.setValue(option!.attributes('value'));
      await nextTick();
    };

    await selectType('object');
    let panel = wrapper.get('details.jsonforms-primevue-mixed-tree-panel');
    expect((panel.element as HTMLDetailsElement).open).toBe(true);

    (panel.element as HTMLDetailsElement).open = false;
    await panel.trigger('toggle');
    expect((panel.element as HTMLDetailsElement).open).toBe(false);

    await selectType('array');
    panel = wrapper.get('details.jsonforms-primevue-mixed-tree-panel');
    expect((panel.element as HTMLDetailsElement).open).toBe(true);
  });
});
