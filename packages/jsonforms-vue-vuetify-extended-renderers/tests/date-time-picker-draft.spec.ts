import dayjs from 'dayjs';
import { ref } from 'vue';
import { expect, it, vi } from 'vitest';
import type { ClockPickerBounds } from '@chobantonov/jsonforms-vue-renderer-common';
import { createDateTimePickerCommit } from '../src/util/dateTimePickerDraft';

it('saves only eligible new date-time selections with the stored milliseconds', () => {
  const date = new Date(2026, 5, 16);
  const stored = ref('2026-06-16T12:30:00.123');
  const discard = vi.fn();
  const onChange = vi.fn((value: string) => (stored.value = value));
  const commit = createDateTimePickerCommit({
    allows: ({ time }) => time !== '12:29:00',
    bounds: ref<ClockPickerBounds>({
      mode: 'date-time',
      empty: false,
      seconds: true,
      millisecond: 123,
    }),
    clockFormat: ref('HH:mm:ss'),
    saveFormat: ref('YYYY-MM-DD[T]HH:mm:ss.SSS'),
    current: ref(dayjs(stored.value)),
    retainPrecision: () => false,
    value: () => stored.value,
    discard,
    onChange,
  });

  commit({ date, time: '12:29:00' });
  commit({ date, time: null });
  commit({ date, time: '12:30:00' });
  expect(discard).not.toHaveBeenCalled();
  expect(onChange).not.toHaveBeenCalled();

  commit({ date, time: '12:31:00' });
  expect(discard).toHaveBeenCalledOnce();
  expect(onChange).toHaveBeenCalledExactlyOnceWith('2026-06-16T12:31:00.123');
});
