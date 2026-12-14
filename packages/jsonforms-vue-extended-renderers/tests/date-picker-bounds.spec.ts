import { describe, expect, it } from 'vitest';
import dayjs from 'dayjs';
import {
  isPickerDateAllowed,
  resolveDatePickerBounds,
  parseTemporalText,
  formatCalendarPeriodDate,
} from '@chobantonov/jsonforms-vue-renderer-common';

describe('date picker schema bounds', () => {
  const date = (schema: Record<string, unknown>, path = 'booking.to') => ({
    path,
    schema: { type: 'string' as const, format: 'date', ...schema },
  });

  it('intersects inclusive and exclusive boundaries, including across month boundaries', () => {
    const bounds = resolveDatePickerBounds(
      date({
        formatMinimum: '2026-01-01',
        formatExclusiveMinimum: '2026-01-31',
        formatMaximum: '2026-04-01',
        formatExclusiveMaximum: '2026-03-01',
      }),
      {},
      true,
    );
    expect(bounds).toEqual({ min: '2026-02-01', max: '2026-02-28' });
    expect(isPickerDateAllowed('2026-02-28', bounds)).toBe(true);
    expect(isPickerDateAllowed('2026-03-01', bounds)).toBe(false);
  });

  it('resolves relative row references and escaped absolute JSON pointers', () => {
    const schema = date(
      {
        formatMinimum: { $data: '1/from' },
        formatExclusiveMaximum: { $data: '/constraints/a~1b~0' },
      },
      'rows.1.to',
    );
    const data = {
      rows: [{ from: '2026-10-01' }, { from: '2026-10-19' }],
      constraints: { 'a/b~': '2026-10-24' },
    };
    expect(resolveDatePickerBounds(schema, data, true)).toEqual({
      min: '2026-10-19',
      max: '2026-10-23',
    });
    data.rows[1].from = '2026-10-22';
    expect(resolveDatePickerBounds(schema, data, true).min).toBe('2026-10-22');
    expect(resolveDatePickerBounds(schema, data, false)).toEqual({});
  });

  it('ignores invalid or missing bounds without manufacturing a date', () => {
    const invalid = date({ formatMinimum: '2026-02-29', formatMaximum: { $data: '3/from' } });
    expect(resolveDatePickerBounds(invalid, {}, true)).toEqual({ min: undefined, max: undefined });
    const empty = { min: '2026-02-02', max: '2026-01-31' };
    expect(isPickerDateAllowed('2026-02-02', empty)).toBe(false);
    expect(isPickerDateAllowed('2026-01-31', empty)).toBe(false);
  });
});

it('checks exact calendar and clock values even with an explicit offset', () => {
  const format = 'YYYY-MM-DD HH:mm Z';
  expect(parseTemporalText('2026-05-11 12:30 +05:30', format)?.toISOString()).toBe(
    '2026-05-11T07:00:00.000Z',
  );
  expect(parseTemporalText('2026-02-31 12:30 +05:30', format)).toBeUndefined();
  expect(parseTemporalText('2026-05-11 12:60 +05:30', format)).toBeUndefined();
  expect(parseTemporalText('2026-05-11 12:30 +05:99', format)).toBeUndefined();
});

describe('calendar periods with an availability filter', () => {
  it('retains the nearest available day inside the period and bounds', () => {
    const base = dayjs('2028-02-27T12:05:37');
    const days = new Set(['2028-02-24', '2028-02-25', '2028-02-29', '2028-03-01']);
    const allows = (date: string) => days.has(date);
    expect(formatCalendarPeriodDate(base, 'month', {}, allows)?.format('YYYY-MM-DD HH:mm:ss')).toBe(
      '2028-02-25 12:05:37',
    );
    expect(
      formatCalendarPeriodDate(base, 'month', { min: '2028-02-26' }, allows)?.format('YYYY-MM-DD'),
    ).toBe('2028-02-29');
  });

  it('offers no date when the only permitted day lies outside the period or bounds', () => {
    const base = dayjs('2028-02-29');
    const allows = (date: string) => date === '2028-03-01';
    expect(formatCalendarPeriodDate(base, 'month', {}, allows)).toBeUndefined();
    expect(formatCalendarPeriodDate(base, 'year', { max: '2028-02-29' }, allows)).toBeUndefined();
    expect(formatCalendarPeriodDate(base, 'year', {}, allows)?.format('YYYY-MM-DD')).toBe(
      '2028-03-01',
    );
  });
});
