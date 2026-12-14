import { JsonForms } from '@jsonforms/vue';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { markRaw, nextTick } from 'vue';
import { antdvCells, antdvRenderers } from '../../src/renderers';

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
      const select = wrapper.get('select');
      const option = select
        .findAll('option')
        .find((entry) => entry.text().toLowerCase().includes(type));
      expect(option).toBeDefined();
      await select.setValue(option!.attributes('value'));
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
