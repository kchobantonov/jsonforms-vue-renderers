import { JsonForms } from '@jsonforms/vue';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { markRaw, nextTick } from 'vue';
import { shadcnCells, shadcnRenderers } from '../../src/renderers';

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
      const select = wrapper.get('select');
      const option = select
        .findAll('option')
        .find((entry) => entry.text().toLowerCase().includes(type));
      expect(option).toBeDefined();
      await select.setValue(option!.attributes('value'));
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
