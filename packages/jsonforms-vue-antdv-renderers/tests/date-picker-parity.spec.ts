import { describe, expect, it } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { JsonForms } from '@jsonforms/vue';
import { markRaw, nextTick } from 'vue';
import { DatePicker, TimePicker } from 'ant-design-vue';
import DateRenderer from '../src/controls/DateControlRenderer.vue';
import TimeRenderer from '../src/controls/TimeControlRenderer.vue';
import DateTimeRenderer from '../src/controls/DateTimeControlRenderer.vue';

describe('date picker commits', () => {
  it.each([
    ['YYYY-MM', 'YYYY.MM', '2024-01', '2024-06', '2024.06'],
    ['YYYY', 'YYYY', '2024', '2026', '2026'],
  ])(
    'selects %s without needing a day or OK',
    async (saveFormat, format, initial, title, expected) => {
      const view = mount(JsonForms, {
        props: {
          schema: { type: 'string' },
          data: initial,
          uischema: {
            type: 'Control',
            scope: '#',
            options: { dateSaveFormat: saveFormat, dateFormat: format },
          },
          renderers: markRaw([{ tester: () => 10, renderer: DateRenderer }]),
        },
        attachTo: document.body,
      });
      try {
        await view.get('input').trigger('focus');
        await view.get('input').trigger('mousedown');
        await view.get('input').trigger('click');
        await new Promise((resolve) => setTimeout(resolve, 100));
        await flushPromises();
        const month = document.querySelector<HTMLElement>(`td[title="${title}"]`);
        expect(month).not.toBeNull();
        month!.click();
        await flushPromises();
        await nextTick();
        expect((view.get('input').element as HTMLInputElement).value).toBe(expected);
        expect(view.findComponent(DatePicker).props('value').format(saveFormat)).toBe(title);
      } finally {
        view.unmount();
      }
    },
  );
  it.each([
    [TimeRenderer, TimePicker, '13:37:00', { timeSaveFormat: 'HH:mm:ss' }],
    [
      DateTimeRenderer,
      DatePicker,
      '2024-01-15T13:37:00',
      { dateTimeSaveFormat: 'YYYY-MM-DDTHH:mm:ss' },
    ],
  ])(
    'keeps the controlled date identity on a focus-related rerender',
    async (renderer, picker, data, options) => {
      const view = mount(JsonForms, {
        props: {
          schema: { type: 'string' },
          data,
          uischema: { type: 'Control', scope: '#', options },
          renderers: markRaw([{ tester: () => 10, renderer }]),
        },
      });
      try {
        const value = view.findComponent(picker).props('value');
        await view.get('input').trigger('focus');
        await flushPromises();
        expect(view.findComponent(picker).props('value')).toBe(value);
      } finally {
        view.unmount();
      }
    },
  );
});
