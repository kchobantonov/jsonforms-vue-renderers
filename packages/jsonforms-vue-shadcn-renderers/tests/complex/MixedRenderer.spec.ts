import { JsonForms } from '@jsonforms/vue';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { markRaw, nextTick } from 'vue';
import { shadcnCells, shadcnRenderers } from '../../src/renderers';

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
        renderers: markRaw(shadcnRenderers),
        cells: markRaw(shadcnCells),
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
    let trigger = wrapper.get('.jsonforms-shadcn-mixed-tree-panel-trigger');
    expect(trigger.attributes('data-state')).toBe('open');

    await trigger.trigger('click');
    expect(trigger.attributes('data-state')).toBe('closed');

    await selectType('array');
    trigger = wrapper.get('.jsonforms-shadcn-mixed-tree-panel-trigger');
    expect(trigger.attributes('data-state')).toBe('open');
  });
});
