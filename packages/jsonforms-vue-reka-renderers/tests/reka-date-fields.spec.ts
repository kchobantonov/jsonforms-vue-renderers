import { CalendarDate, CalendarDateTime, Time } from '@internationalized/date';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import ClearableField from '../src/controls/ClearableField.vue';
import RekaDatePicker from '../src/controls/RekaDatePicker.vue';
import { dateValueOutput } from '../src/controls/common';

describe('Reka date and time fields', () => {
  it('renders date segments with their visible values', () => {
    const wrapper = mount(RekaDatePicker, {
      props: {
        id: 'date-input',
        modelValue: new CalendarDate(2026, 7, 9),
      },
    });

    const text = wrapper
      .findAll('.jsonforms-reka-date-segment')
      .map((segment) => segment.text())
      .join(' ');

    expect(text).toContain('2026');
    expect(text).toContain('7');
    expect(text).toContain('9');
  });

  it('renders time segments for date-time values', () => {
    const wrapper = mount(RekaDatePicker, {
      props: {
        id: 'date-time-input',
        modelValue: new CalendarDateTime(2026, 7, 9, 14, 5, 6),
        includeTime: true,
        hourCycle: 24,
      },
    });

    const parts = wrapper
      .findAll('.jsonforms-reka-date-segment')
      .map((segment) => segment.attributes('data-reka-date-field-segment'));

    expect(parts).toEqual(
      expect.arrayContaining(['year', 'month', 'day', 'hour', 'minute', 'second']),
    );
  });

  it('emits the selected calendar date', async () => {
    const wrapper = mount(RekaDatePicker, {
      props: {
        id: 'select-date-input',
        modelValue: new CalendarDate(2026, 7, 1),
      },
    });

    await wrapper.get('.jsonforms-reka-date-trigger').trigger('click');
    await wrapper.get('[data-value="2026-07-09"]:not([data-outside-view])').trigger('click');

    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]?.toString()).toBe('2026-07-09');
  });

  it('serializes selected date and time values', () => {
    expect(dateValueOutput(new CalendarDate(2026, 7, 9), 'YYYY-MM-DD')).toBe('2026-07-09');
    expect(dateValueOutput(new CalendarDateTime(2026, 7, 9, 14, 5, 6), 'YYYY-MM-DDTHH:mm:ss')).toBe(
      '2026-07-09T14:05:06',
    );
    expect(dateValueOutput(new Time(14, 5, 6), 'HH:mm:ss')).toBe('14:05:06');
  });

  it('emits clear when the clear action is clicked', async () => {
    const wrapper = mount(ClearableField, {
      props: { show: true },
      slots: { default: '<input value="value" />' },
    });

    await wrapper.get('button[aria-label="Clear value"]').trigger('click');

    expect(wrapper.emitted('clear')).toHaveLength(1);
  });
});
