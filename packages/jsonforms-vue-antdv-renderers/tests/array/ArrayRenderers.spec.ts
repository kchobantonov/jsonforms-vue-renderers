import { JsonForms } from '@jsonforms/vue';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { markRaw, nextTick } from 'vue';
import { antdvCells, antdvRenderers } from '../../src/renderers';

const data = [{ name: 'Legacy label', done: true, details: { value: 'Nested' } }];
const schema = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      done: { type: 'boolean' },
      details: {
        type: 'object',
        properties: { value: { type: 'string' } },
      },
    },
  },
};
const options = { elementLabelProp: 'done', childLabelProp: 'name' };

const mountForms = (type: 'Control' | 'ListWithDetail') =>
  mount(JsonForms, {
    props: {
      data,
      schema,
      uischema: { type, scope: '#', options },
      renderers: markRaw(antdvRenderers),
      cells: markRaw(antdvCells),
    },
    attachTo: document.body,
  });

describe('array item renderers', () => {
  it('uses a nested array layout and prefers elementLabelProp', async () => {
    const wrapper = mountForms('Control');
    await nextTick();

    expect(wrapper.find('.jsonforms-antdv-array-table').exists()).toBe(false);
    expect(wrapper.find('.array-list-item-label').text()).toBe('true');
  });

  it('supports ListWithDetail and prefers elementLabelProp', async () => {
    const wrapper = mountForms('ListWithDetail');
    await nextTick();

    expect(wrapper.find('.list-with-detail').exists()).toBe(true);
    expect(wrapper.find('.list-with-detail-item-label').text()).toBe('true');
  });
});
