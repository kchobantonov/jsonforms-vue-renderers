import { JsonForms } from '@jsonforms/vue';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { markRaw, nextTick } from 'vue';
import { antdvCells, antdvRenderers } from '../../src/renderers';

import MixedTypeSelect from '../../src/complex/components/MixedTypeSelect.vue';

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
        renderers: markRaw(antdvRenderers),
        cells: markRaw(antdvCells),
      },
      attachTo: document.body,
    });

    const selectType = async (type: 'object' | 'array') => {
      const selector = wrapper.getComponent(MixedTypeSelect);
      const option = selector.props('items').find((entry) => entry.label.toLowerCase() === type);
      expect(option).toBeDefined();
      selector.vm.$emit('change', option!.value);
      await nextTick();
    };

    await selectType('object');
    const header = () => wrapper.get('.jsonforms-antdv-mixed-tree-panel .ant-collapse-header');
    expect(header().attributes('aria-expanded')).toBe('true');

    await header().trigger('click');
    expect(header().attributes('aria-expanded')).toBe('false');

    await selectType('array');
    expect(header().attributes('aria-expanded')).toBe('true');
    wrapper.unmount();
  });
});
