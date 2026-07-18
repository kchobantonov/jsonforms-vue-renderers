import { clearAllIds } from '@jsonforms/core';
import { beforeEach, describe, expect, it } from 'vitest';
import BooleanToggleControlRenderer from '../../../src/controls/BooleanToggleControlRenderer.vue';
import { entry as booleanToggleControlRendererEntry } from '../../../src/controls/BooleanToggleControlRenderer.entry';
import { mountJsonForms } from '../util';

describe('BooleanToggleControlRenderer.vue', () => {
  const schema = {
    type: 'boolean',
    title: 'Boolean as Toggle',
  };
  const uischema = {
    type: 'Control',
    scope: '#',
    options: {
      toggle: true,
    },
  };
  let wrapper: ReturnType<typeof mountJsonForms>;

  beforeEach(() => {
    clearAllIds();
    wrapper = mountJsonForms(
      false,
      schema,
      [booleanToggleControlRendererEntry],
      uischema,
    );
  });

  it('renders the toggle and label in one inline row', () => {
    expect(wrapper.getComponent(BooleanToggleControlRenderer)).toBeTruthy();
    const row = wrapper.get('.jsonforms-primevue-inline-label');
    expect(row.find('.p-toggleswitch').exists()).toBe(true);
    expect(row.find('label').text()).toBe('Boolean as Toggle');
  });

  it('updates the boolean value', async () => {
    await wrapper.get('.p-toggleswitch input').trigger('click');
    expect(wrapper.vm.$data.event.data).toBe(true);
  });
});
