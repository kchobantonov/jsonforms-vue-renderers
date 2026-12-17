import {
  clockCalendarBounds,
  clockPickerWindow,
  explicitClockViews,
  isPickerDateAllowed,
  useClockPickerBounds,
  type ClockPickerMode,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { JsonSchema } from '@jsonforms/core';
import dayjs, { type Dayjs } from 'dayjs';
import { computed, unref, type Ref } from 'vue';

type DisabledTime = {
  disabledHours?: () => number[];
  disabledMinutes?: (hour: number) => number[];
  disabledSeconds?: (hour: number, minute: number) => number[];
};
type NativeOptions = DisabledTime & {
  disabledDate?: (value: Dayjs) => boolean;
  disabledTime?: (value: Dayjs | null) => DisabledTime;
};
const hours = Array.from({ length: 24 }, (_, index) => index);
const minutesOrSeconds = Array.from({ length: 60 }, (_, index) => index);

function asSeconds(clock: string | undefined, fallback: number) {
  if (!clock) return fallback;
  const [hour, minute, second = 0] = clock.split(':').map(Number);
  return hour * 3600 + minute * 60 + second;
}

export function useAntdvClockPicker(
  control: Readonly<Ref<{ path: string; schema: JsonSchema }>>,
  options: Readonly<
    Ref<{ ampm?: boolean; restrict?: boolean; views?: unknown; timeSaveFormat?: string }>
  >,
  formats: Readonly<Ref<string>>,
  mode: ClockPickerMode,
  nativeOptions: () => NativeOptions,
  saveFormat?: Readonly<Ref<string>>,
) {
  const views = computed(() => explicitClockViews(options.value.views));
  const columns = computed(() => ({
    showHour: views.value?.includes('hours'),
    showMinute: views.value?.includes('minutes'),
    showSecond: views.value?.includes('seconds') ?? formats.value.includes('s'),
    use12Hours: options.value.ampm === true && views.value?.includes('hours') !== false,
  }));
  const bounds = useClockPickerBounds(
    control,
    options,
    mode,
    () => !!views.value || columns.value.showSecond,
    saveFormat,
    formats,
  );
  function disabledDate(date: Dayjs) {
    return (
      bounds.value.empty ||
      !isPickerDateAllowed(date.format('YYYY-MM-DD'), clockCalendarBounds(bounds.value)) ||
      nativeOptions().disabledDate?.(date) === true
    );
  }
  function disabledTime(value: Dayjs | Ref<Dayjs> | null): DisabledTime {
    // The time-only panel refreshes its «now» ref on every render. Bounds
    // have no calendar dependency there, so only read the date for date-time.
    const date = mode === 'date-time' ? unref(value) : null;
    const day = mode === 'date-time' ? date?.format('YYYY-MM-DD') : undefined;
    const window = clockPickerWindow(bounds.value, day);
    const min = asSeconds(window.min, 0);
    const max = asSeconds(window.max, 86399);
    const native = nativeOptions();
    const callbacks = native.disabledTime
      ? native.disabledTime(mode === 'time' ? dayjs() : date)
      : native;
    const blocks = (start: number, end: number) => window.empty || start > max || end < min;
    return {
      disabledHours: () => {
        const disabled = callbacks.disabledHours?.() ?? [];
        return hours.filter(
          (hour) => disabled.includes(hour) || blocks(hour * 3600, hour * 3600 + 3599),
        );
      },
      disabledMinutes: (hour) => {
        const disabled = callbacks.disabledMinutes?.(hour) ?? [];
        return minutesOrSeconds.filter((minute) => {
          const start = hour * 3600 + minute * 60;
          return disabled.includes(minute) || blocks(start, start + 59);
        });
      },
      disabledSeconds: (hour, minute) => {
        const disabled = callbacks.disabledSeconds?.(hour, minute) ?? [];
        return minutesOrSeconds.filter((second) => {
          const instant = hour * 3600 + minute * 60 + second;
          return disabled.includes(second) || blocks(instant, instant);
        });
      },
    };
  }
  return { bounds, columns, disabledDate, disabledTime };
}
