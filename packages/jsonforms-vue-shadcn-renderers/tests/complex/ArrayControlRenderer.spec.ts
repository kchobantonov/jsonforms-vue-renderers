import { JsonForms } from '@jsonforms/vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { markRaw, nextTick } from 'vue';
import { shadcnCells, shadcnRenderers } from '../../src/renderers';
import '../../src/styles/shadcn.css';

describe('ArrayControlRenderer', () => {
  let wrapper: VueWrapper | undefined;

  afterEach(() => {
    vi.useRealTimers();
    wrapper?.unmount();
    wrapper = undefined;
  });

  it('renders object array items as semantic table rows', async () => {
    vi.useFakeTimers();
    const changes: any[] = [];
    wrapper = mount(JsonForms, {
      props: {
        data: [
          {
            date: '2001-09-10',
            dateTime: '2001-09-10T12:30:00',
            time: '12:30:00',
            message: 'This is an example message',
            count: 1,
            score: 1.5,
            enum: 'one',
            oneOfEnum: 'test',
          },
          {
            date: '2026-07-18',
            dateTime: '2026-07-18T14:45:00',
            time: '14:45:00',
            message: 'Get ready for booohay',
            count: 2,
            score: 2.5,
            enum: 'two',
            oneOfEnum: 'test',
          },
        ],
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              date: { type: 'string', format: 'date' },
              dateTime: { type: 'string', format: 'date-time' },
              time: { type: 'string', format: 'time' },
              message: { type: 'string', maxLength: 5 },
              count: { type: 'integer' },
              score: { type: 'number' },
              enum: { type: 'string', enum: ['one', 'two'] },
              oneOfEnum: {
                type: 'string',
                oneOf: [{ const: 'test', title: 'Test' }],
              },
            },
          },
        },
        uischema: {
          type: 'Control',
          scope: '#',
          options: {
            table: true,
          },
        },
        config: {
          restrict: true,
        },
        renderers: markRaw(shadcnRenderers),
        cells: markRaw(shadcnCells),
        onChange: (event) => changes.push(event),
      },
      attachTo: document.body,
    });

    await nextTick();

    const rows = wrapper.findAll('tbody > tr');
    expect(rows).toHaveLength(2);

    for (const row of rows) {
      expect(row.element.children).toHaveLength(9);
      expect(Array.from(row.element.children).every((cell) => cell.tagName === 'TD')).toBe(true);
      expect(window.getComputedStyle(row.element).display).toBe('table-row');
      expect(row.findAll('button[aria-label="Clear value"]')).toHaveLength(8);
    }

    expect(wrapper.find('tbody label').exists()).toBe(false);
    expect(wrapper.find('tbody [data-slot="field-description"]').exists()).toBe(false);
    expect(wrapper.find('tbody [data-slot="field-error"]').exists()).toBe(false);
    expect(wrapper.find('button[aria-label^="Validation error:"]').exists()).toBe(true);

    const message = rows[0].findAll('td')[3].find('input');
    await message.setValue('abcdef');
    await vi.advanceTimersByTimeAsync(300);
    await nextTick();
    expect(changes.at(-1)?.data[0].message).toBe('abcdef');

    await message.setValue('😀abcd');
    await vi.advanceTimersByTimeAsync(300);
    expect(changes.at(-1)?.data[0].message).toBe('😀abcd');
    await message.setValue('😀abcde');
    expect(message.element.value).toBe('😀abcd');

    expect(rows[0].findAll('input[type="date"]')).toHaveLength(0);
    expect(rows[0].findAll('input[type="time"]')).toHaveLength(0);
    expect(rows[0].findAll('input[type="datetime-local"]')).toHaveLength(0);
    expect(rows[0].findAll('button[aria-label^="Choose"]')).toHaveLength(3);
  });
});
