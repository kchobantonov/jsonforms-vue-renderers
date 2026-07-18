import { mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import TemporalPicker from '../../src/components/TemporalPicker.vue';
import '../../src/styles/shadcn.css';

describe('TemporalPicker', () => {
  let wrapper: VueWrapper | undefined;

  afterEach(() => {
    wrapper?.unmount();
    wrapper = undefined;
  });

  it('uses the shadcn calendar popover with month and year selectors', async () => {
    wrapper = mount(TemporalPicker, {
      props: {
        mode: 'date',
        modelValue: '2026-07-18',
        displayFormat: 'MM/DD/YYYY',
        saveFormat: 'YYYY-MM-DD',
        formats: ['YYYY-MM-DD'],
      },
      attachTo: document.body,
    });

    expect(wrapper.find('input[type="date"]').exists()).toBe(false);
    expect(wrapper.get('input[type="text"]').element.value).toBe('07/18/2026');

    await wrapper.get('button[aria-label="Choose date"]').trigger('click');

    expect(wrapper.find('[data-slot="popover-content"]').exists()).toBe(true);
    expect(wrapper.find('select[aria-label="Month"]').exists()).toBe(true);
    expect(wrapper.find('select[aria-label="Year"]').exists()).toBe(true);
    expect(wrapper.findAll('.jsonforms-shadcn-calendar-day').length).toBeGreaterThan(27);
  });

  it.each([
    ['time', '12:30:00', 'HH:mm:ss', 'Choose time'],
    ['date-time', '2026-07-18T12:30:00', 'YYYY-MM-DD HH:mm:ss', 'Choose date and time'],
  ] as const)(
    'uses the composed picker instead of a native %s input',
    async (mode, modelValue, displayFormat, triggerLabel) => {
      wrapper = mount(TemporalPicker, {
        props: {
          mode,
          modelValue,
          displayFormat,
          saveFormat:
            mode === 'time' ? 'HH:mm:ss' : 'YYYY-MM-DDTHH:mm:ss',
          formats:
            mode === 'time'
              ? ['HH:mm:ss', 'HH:mm']
              : ['YYYY-MM-DDTHH:mm:ss'],
          useSeconds: true,
        },
        attachTo: document.body,
      });

      expect(wrapper.find('input[type="time"]').exists()).toBe(false);
      expect(wrapper.find('input[type="datetime-local"]').exists()).toBe(false);

      await wrapper.get(`button[aria-label="${triggerLabel}"]`).trigger('click');

      expect(wrapper.find('input[aria-label="Hours"]').exists()).toBe(true);
      expect(wrapper.find('input[aria-label="Minutes"]').exists()).toBe(true);
      expect(wrapper.find('input[aria-label="Seconds"]').exists()).toBe(true);
    },
  );
});
