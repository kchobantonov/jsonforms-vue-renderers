import { describe, expect, it } from 'vitest';
import {
  clockCalendarBounds,
  clockPickerWindow,
  isClockSelectionAllowed,
  resolveClockPickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';

const control = (schema: Record<string, unknown>) => ({ path: 'appointment.to', schema });

describe('clock picker bounds', () => {
  it('rounds the intersection toward eligible whole minutes', () => {
    const result = resolveClockPickerBounds(
      control({
        formatMinimum: { $data: '1/from' },
        formatExclusiveMinimum: '09:30:00Z',
        formatMaximum: '12:00:59Z',
        formatExclusiveMaximum: '11:59:59Z',
      }),
      { appointment: { from: '09:30:30Z' } },
      'time',
      false,
      true,
    );
    expect(clockPickerWindow(result)).toEqual({ min: '09:31', max: '11:59', empty: false });
    expect(isClockSelectionAllowed(result, '09:30')).toBe(false);
    expect(isClockSelectionAllowed(result, '09:31')).toBe(true);
  });

  it('retains exclusive second precision without wrapping an empty range to midnight', () => {
    const crossing = resolveClockPickerBounds(
      control({ formatExclusiveMinimum: '23:59:59Z' }),
      {},
      'time',
      true,
      true,
    );
    expect(crossing.empty).toBe(true);
    expect(isClockSelectionAllowed(crossing, '00:00:00')).toBe(false);
    const seconds = resolveClockPickerBounds(
      control({ formatExclusiveMinimum: '09:30:30.5Z', formatExclusiveMaximum: '09:30:32Z' }),
      {},
      'time',
      true,
      true,
    );
    expect(clockPickerWindow(seconds)).toEqual({ min: '09:30:31', max: '09:30:31', empty: false });
  });

  it.each([
    ['time', '09:30:00', 34_200_000],
    ['date-time', '2026-06-15T09:30:00', Date.parse('2026-06-15T09:30:00Z')],
  ] as const)(
    'keeps fractional %s limits between representable picker values',
    (mode, raw, boundary) => {
      const minimum = resolveClockPickerBounds(
        control({ formatMinimum: `${raw}.000000000001Z` }),
        {},
        mode,
        false,
        true,
      );
      expect(minimum.min).toBe(boundary + 60_000);

      const exclusiveMaximum = resolveClockPickerBounds(
        control({ formatExclusiveMaximum: `${raw}.000000000001Z` }),
        {},
        mode,
        true,
        true,
      );
      expect(exclusiveMaximum.max).toBe(boundary);

      const maximum = resolveClockPickerBounds(
        control({ formatMaximum: `${raw}.999999999999Z` }),
        {},
        mode,
        true,
        true,
      );
      expect(maximum.max).toBe(boundary);
    },
  );

  it('projects date-time bounds onto the selected calendar day', () => {
    const dated = resolveClockPickerBounds(
      control({
        formatMinimum: '2026-06-15T12:00:30',
        formatExclusiveMaximum: '2026-06-17T00:00:00',
      }),
      {},
      'date-time',
      false,
      true,
    );
    expect(clockCalendarBounds(dated)).toEqual({ min: '2026-06-15', max: '2026-06-16' });
    expect(clockPickerWindow(dated, '2026-06-15').min).toBe('12:01');
    expect(clockPickerWindow(dated, '2026-06-16').min).toBeUndefined();
    expect(isClockSelectionAllowed(dated, '09:00', '2026-06-15')).toBe(false);
    expect(isClockSelectionAllowed(dated, '09:00', '2026-06-16')).toBe(true);
  });

  it('compares explicit date-time offsets as instants and accepts out-of-range selections when unrestricted', () => {
    const settings = control({ formatExclusiveMinimum: '2026-06-15T12:00:00+02:00' });
    const restricted = resolveClockPickerBounds(settings, {}, 'date-time', false, true);
    expect(restricted.min).toBe(Date.parse('2026-06-15T10:01:00Z'));
    const unrestricted = resolveClockPickerBounds(settings, {}, 'date-time', false, false);
    expect(isClockSelectionAllowed(unrestricted, '00:00', '2026-06-15')).toBe(true);
    expect(isClockSelectionAllowed(unrestricted, '00:00', '2026-02-31')).toBe(false);
  });
});
