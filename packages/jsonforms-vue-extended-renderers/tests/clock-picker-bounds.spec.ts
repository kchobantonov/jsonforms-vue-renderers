import { describe, expect, it } from 'vitest';
import {
  clockCalendarBounds,
  clockPickerWindow,
  clockPickerWallTime,
  formatClockPickerValue,
  isClockSelectionAllowed,
  parseTimePickerSelection,
  parseTemporalText,
  resolveClockPickerBounds,
  storedClockPickerOffset,
} from '@chobantonov/jsonforms-vue-renderer-common';

const control = (schema: Record<string, unknown>) => ({ path: 'appointment.to', schema });
const utcTimeFormat = 'HH:mm:ss[Z]';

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
      utcTimeFormat,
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
      utcTimeFormat,
    );
    expect(crossing.empty).toBe(true);
    expect(isClockSelectionAllowed(crossing, '00:00:00')).toBe(false);
    const seconds = resolveClockPickerBounds(
      control({ formatExclusiveMinimum: '09:30:30.5Z', formatExclusiveMaximum: '09:30:32Z' }),
      {},
      'time',
      true,
      true,
      utcTimeFormat,
    );
    expect(clockPickerWindow(seconds)).toEqual({ min: '09:30:31', max: '09:30:31', empty: false });
  });

  it('projects offset limits onto the clock serialized by the picker', () => {
    const bounds = resolveClockPickerBounds(
      control({
        formatMinimum: '11:57:00+02:00',
        formatExclusiveMaximum: '12:00:00+02:00',
      }),
      {},
      'time',
      false,
      true,
      utcTimeFormat,
    );
    expect(clockPickerWindow(bounds)).toEqual({ min: '09:57', max: '09:59', empty: false });
    expect(isClockSelectionAllowed(bounds, '09:59')).toBe(true);
    expect(isClockSelectionAllowed(bounds, '10:00')).toBe(false);
  });

  it('keeps offset limits on their reference day when the UTC clock crosses midnight', () => {
    const bounds = resolveClockPickerBounds(
      control({ formatMinimum: '03:00:00+10:00', formatMaximum: '15:00:00Z' }),
      {},
      'time',
      false,
      true,
      'HH:mm:ss[-10:00]',
    );
    expect(clockPickerWindow(bounds)).toEqual({ min: undefined, max: '05:00', empty: false });
    expect(isClockSelectionAllowed(bounds, '00:00')).toBe(true);
    expect(isClockSelectionAllowed(bounds, '23:00')).toBe(false);
  });

  it('bounds the displayed second using the fraction that will be saved', () => {
    const bounds = resolveClockPickerBounds(
      control({
        formatExclusiveMinimum: '09:30:00.123000000001Z',
        formatMaximum: '09:30:03.122999999999Z',
      }),
      {},
      'time',
      true,
      true,
      'HH:mm:ss.SSS[Z]',
      123,
    );
    expect(clockPickerWindow(bounds)).toEqual({
      min: '09:30:01',
      max: '09:30:02',
      empty: false,
    });
    expect(isClockSelectionAllowed(bounds, '09:30:00')).toBe(false);
    expect(isClockSelectionAllowed(bounds, '09:30:02')).toBe(true);
    expect(isClockSelectionAllowed(bounds, '09:30:02.000000000001')).toBe(false);
    expect(isClockSelectionAllowed(bounds, '09:30:03')).toBe(false);
  });

  it('applies the retained milliseconds before attaching the local offset', () => {
    expect(parseTimePickerSelection('01:59:38', 'HH:mm:ss', 123)?.format('HH:mm:ss.SSS')).toBe(
      '01:59:38.123',
    );
  });

  it('uses an explicitly displayed fixed offset, including offsets under one hour', () => {
    const value = '01:59:38.123-0015';
    const save = 'HH:mm:ss.SSSZZ';
    const offset = storedClockPickerOffset(value, 'HH:mm Z', save, 'time');
    const parsed = parseTemporalText(value, save);
    expect(clockPickerWallTime(parsed, offset)?.format('HH:mm:ss.SSS')).toBe('01:59:38.123');
    expect(storedClockPickerOffset(value, 'HH:mm [Z]', save, 'time')).toBeUndefined();
    const edited = parseTimePickerSelection('02:00:00', 'HH:mm:ss', 123, offset)!;
    expect(formatClockPickerValue(edited, 'HH:mm:ss.SSSZ', offset)).toBe('02:00:00.123-00:15');
  });

  it('projects date-time boundaries onto the stored calendar day', () => {
    const date = '2026-03-08';
    const bounds = resolveClockPickerBounds(
      control({ formatMinimum: '2026-03-07T21:00:35Z', formatMaximum: '2026-03-07T21:00:39Z' }),
      {},
      'date-time',
      true,
      true,
      'YYYY-MM-DDTHH:mm:ss.SSSZ',
      123,
      '+05:45',
    );
    expect(clockCalendarBounds(bounds)).toEqual({ min: date, max: date });
    expect(clockPickerWindow(bounds, date)).toEqual({
      min: '02:45:35',
      max: '02:45:38',
      empty: false,
    });
    expect(isClockSelectionAllowed(bounds, '02:45:38', date)).toBe(true);
    expect(isClockSelectionAllowed(bounds, '02:45:39', date)).toBe(false);
  });

  it('projects date-time limits into the literal offset in the save format', () => {
    const bounds = resolveClockPickerBounds(
      control({ formatMinimum: '2026-06-16T12:00:00Z', formatMaximum: '2026-06-16T13:00:00Z' }),
      {},
      'date-time',
      false,
      true,
      'YYYY-MM-DDTHH:mm:ss[+02:00]',
    );
    expect(clockPickerWindow(bounds, '2026-06-16')).toEqual({
      min: '14:00',
      max: '15:00',
      empty: false,
    });
    expect(isClockSelectionAllowed(bounds, '04:00', '2026-06-16')).toBe(false);
    expect(isClockSelectionAllowed(bounds, '14:00', '2026-06-16')).toBe(true);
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
        utcTimeFormat,
      );
      expect(minimum.min).toBe(boundary + 60_000);

      const exclusiveMaximum = resolveClockPickerBounds(
        control({ formatExclusiveMaximum: `${raw}.000000000001Z` }),
        {},
        mode,
        true,
        true,
        utcTimeFormat,
      );
      expect(exclusiveMaximum.max).toBe(boundary);

      const maximum = resolveClockPickerBounds(
        control({ formatMaximum: `${raw}.999999999999Z` }),
        {},
        mode,
        true,
        true,
        utcTimeFormat,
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
