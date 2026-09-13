import { describe, it, expect, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { JsonForms } from '@jsonforms/vue';
import { defineComponent, h, markRaw } from 'vue';
import { rankWith, uiTypeIs } from '@jsonforms/core';
import Group from '../src/renderers/GroupRenderer.vue';
import { createVuetify } from 'vuetify';
const child = defineComponent({
  setup: () => () => h('input', { 'aria-label': 'Child', value: 'preserved' }),
});
describe('Group options', () => {
  it('uses collapse state, preserves children, and tracks data indicators', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    const ui = {
      type: 'Group',
      label: 'Details',
      options: { collapsible: true, collapsed: true, showDataIndicator: true },
      elements: [{ type: 'Control', scope: '#/properties/value' }],
    };
    const view = mount(JsonForms, {
      props: {
        schema: { type: 'object', properties: { value: {} } },
        data: { value: 0 },
        uischema: ui,
        renderers: markRaw([
          { tester: rankWith(10, uiTypeIs('Group')), renderer: Group },
          { tester: rankWith(10, uiTypeIs('Control')), renderer: child },
        ]),
      },
      global: { plugins: [createVuetify()] },
      attachTo: document.body,
    });
    try {
      await flushPromises();
      const toggle = () => view.get('[aria-expanded]');
      expect(toggle().attributes('aria-expanded')).toBe('false');
      expect(view.find('[data-group-indicator]').exists()).toBe(true);
      const input = view.get('input').element;
      await toggle().trigger('click');
      await flushPromises();
      expect(toggle().attributes('aria-expanded')).toBe('true');
      await view.setProps({ data: { value: false } });
      await flushPromises();
      expect(toggle().attributes('aria-expanded')).toBe('true');
      expect(view.find('[data-group-indicator]').exists()).toBe(true);
      await toggle().trigger('click');
      await flushPromises();
      expect(view.get('input').element).toBe(input);
      await view.setProps({ data: { value: ' ' } });
      await flushPromises();
      expect(view.find('[data-group-indicator]').exists()).toBe(false);
      await view.setProps({ uischema: { ...ui, options: { ...ui.options, collapsed: false } } });
      await flushPromises();
      expect(toggle().attributes('aria-expanded')).toBe('true');
      await view.setProps({ uischema: { ...ui, options: { ...ui.options, collapsible: false } } });
      await flushPromises();
      expect(view.find('[aria-expanded]').exists()).toBe(false);
      expect(view.get('input').isVisible()).toBe(true);
    } finally {
      view.unmount();
      vi.unstubAllGlobals();
    }
  });
});
