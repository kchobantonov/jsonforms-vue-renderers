import { JsonForms } from '@jsonforms/vue';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { markRaw, nextTick } from 'vue';
import { shadcnCells, shadcnRenderers } from '../../src/renderers';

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
      renderers: markRaw(shadcnRenderers),
      cells: markRaw(shadcnCells),
    },
    attachTo: document.body,
  });

describe('array item renderers', () => {
  it('uses a nested array layout and prefers elementLabelProp', async () => {
    const wrapper = mountForms('Control');
    await nextTick();

    expect(wrapper.find('.jsonforms-shadcn-array-table').exists()).toBe(false);
    expect(wrapper.find('.jsonforms-shadcn-array-list-item-label').text()).toBe('true');
  });

  it('supports ListWithDetail and prefers elementLabelProp', async () => {
    const wrapper = mountForms('ListWithDetail');
    await nextTick();

    expect(wrapper.find('.jsonforms-shadcn-list-with-detail').exists()).toBe(true);
    expect(wrapper.find('.jsonforms-shadcn-list-with-detail-item-label').text()).toBe('true');
  });

  it('uses the first primitive field and falls back to the one-based item name', async () => {
    const wrapper = mountForms('ListWithDetail');
    await wrapper.setProps({ uischema: { type: 'ListWithDetail', scope: '#' } });
    const label = () => wrapper.get('.jsonforms-shadcn-list-with-detail-item-label').text();
    expect(label()).toBe('Legacy label');

    await wrapper.setProps({ data: [{ name: ' ', done: true }] });
    expect(label()).toBe('Item 1');
    wrapper.unmount();
  });
});
