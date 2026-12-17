// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import CalendarPeriodPicker from '../src/components/CalendarPeriodPicker.vue';

it('normalizes locale separators and keeps a usable month list for invalid locales', async () => {
  const picker = mount(CalendarPeriodPicker, {
    props: { view: 'month', value: '2026-07-16', locale: 'bg_BG' },
  });
  const label = (locale?: string) =>
    new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2026, 6, 1)),
    );
  const selected = () => picker.get('button[aria-pressed="true"]');
  try {
    expect(selected().text()).toBe(label('bg-BG'));
    await picker.setProps({ locale: 'invalid_locale_!' });
    expect(selected().text()).toBe(label());
    await selected().trigger('click');
    expect(picker.emitted('select')).toEqual([['2026-07-16']]);
  } finally {
    picker.unmount();
  }
});
