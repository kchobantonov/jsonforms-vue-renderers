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

const mountForms = (type: 'Control' | 'ListWithDetail', table = false) =>
  mount(JsonForms, {
    props: {
      data,
      schema,
      uischema: { type, scope: '#', options: { ...options, table } },
      renderers: markRaw(antdvRenderers),
      cells: markRaw(antdvCells),
    },
    attachTo: document.body,
  });

describe('array item renderers', () => {
  it('renders the opted-in table with Ant Design cells and collection actions', async () => {
    const wrapper = mountForms('Control', true);
    await nextTick();

    const table = wrapper.get('.ant-table');
    const row = table.get('[data-array-table-row="0"]');
    expect(table.get('[data-table-column="name"]').text()).toContain('Name');
    expect(row.get<HTMLInputElement>('input').element.value).toBe('Legacy label');
    expect(row.get('button[aria-label="Remove item 1"]').exists()).toBe(true);
  });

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
