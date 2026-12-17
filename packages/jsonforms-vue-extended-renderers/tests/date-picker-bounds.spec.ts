import { describe, expect, it } from 'vitest';
import dayjs from 'dayjs';
import { createAjv } from '../src/core/validate';
import {
  isPickerDateAllowed,
  materializeIsolatedTemporalBounds,
  resolveDatePickerBounds,
  resolveTemporalLimit,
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

  it('resolves the root value and relative property names as temporal bounds', () => {
    const root = date({ formatExclusiveMinimum: { $data: '' } }, '');
    expect(resolveDatePickerBounds(root, '2026-10-19', true).min).toBe('2026-10-20');

    const byKey = date({ formatMinimum: { $data: '1#' } }, '2026-10-19.to');
    const data = { '2026-10-19': { to: '2026-10-18' } };
    expect(resolveDatePickerBounds(byKey, data, true).min).toBe('2026-10-19');
    expect(resolveTemporalLimit({ $data: '1#' }, [{ to: '2026-10-18' }], '0.to')).toBe(0);
    expect(resolveTemporalLimit({ $data: '2#' }, data, '2026-10-19.to')).toBeUndefined();
  });

  it('materializes external temporal bounds and keeps references within the isolated value', () => {
    const inner = {
      type: 'string' as const,
      format: 'date',
      formatMinimum: { $data: '2/from' },
      formatExclusiveMinimum: { $data: '1/local' },
      formatMaximum: { $data: '/limit' },
    };
    const schema: import('@jsonforms/core').JsonSchema = {
      type: 'object',
      properties: { until: { allOf: [inner] } },
    };
    const source = { limit: '2026-10-24', booking: { from: '2026-10-20' } };
    const resolved = materializeIsolatedTemporalBounds(schema, () => source, [
      'booking',
      'period.key',
    ]);
    expect(resolved.properties?.until.allOf).toEqual([
      {
        ...inner,
        formatMinimum: '2026-10-20',
        formatMaximum: '2026-10-24',
      },
    ]);
    expect(schema.properties?.until.allOf?.[0]).toEqual(inner);
  });

  it('resolves the same referenced bound at each isolated instance depth', () => {
    const schema: import('@jsonforms/core').JsonSchema = {
      type: 'object',
      definitions: {
        'bounded date/~': { type: 'string', format: 'date', formatMinimum: { $data: '2/from' } },
      },
      properties: {
        direct: { $ref: '#/definitions/bounded%20date~1~0' },
        nested: {
          type: 'object',
          properties: { until: { $ref: '#/definitions/bounded%20date~1~0' } },
        },
      },
    };
    const resolved = materializeIsolatedTemporalBounds(schema, () => ({ from: '2026-10-20' }), [
      'booking.dates',
    ]);
    const validate = createAjv().compile(resolved);
    expect(validate({ direct: '2026-10-19' })).toBe(false);
    expect(validate({ direct: '2026-10-20' })).toBe(true);
    expect(validate({ from: '2026-10-22', nested: { until: '2026-10-21' } })).toBe(false);
    expect(validate({ from: '2026-10-22', nested: { until: '2026-10-22' } })).toBe(true);
    expect(schema.definitions?.['bounded date/~']).toHaveProperty('formatMinimum', {
      $data: '2/from',
    });
  });

  it('preserves recursive references when a descendant date uses an absolute bound', () => {
    const schema: import('@jsonforms/core').JsonSchema = {
      $ref: '#/definitions/node',
      definitions: {
        node: {
          type: 'object',
          properties: {
            date: { type: 'string', format: 'date', formatMaximum: { $data: '/limit' } },
            child: { $ref: '#/definitions/node' },
          },
        },
      },
    };
    const resolved = materializeIsolatedTemporalBounds(schema, () => ({ limit: '2026-10-22' }), [
      'literal.key',
    ]);
    const validate = createAjv().compile(resolved);
    expect(validate({ child: { child: { date: '2026-10-22' } } })).toBe(true);
    expect(validate({ child: { child: { date: '2026-10-23' } } })).toBe(false);
  });
});

it('checks exact calendar and clock values even with an explicit offset', () => {
  const format = 'YYYY-MM-DD HH:mm Z';
  expect(parseTemporalText('2026-05-11 12:30 +05:30', format)?.toISOString()).toBe(
    '2026-05-11T07:00:00.000Z',
  );
  expect(parseTemporalText('2026-03-08 02:30 +01:00', format)?.toISOString()).toBe(
    '2026-03-08T01:30:00.000Z',
  );
  expect(parseTemporalText('2026-03-08 +0007 02:30', 'YYYY-MM-DD ZZ HH:mm')?.toISOString()).toBe(
    '2026-03-08T02:23:00.000Z',
  );
  expect(parseTemporalText('2026-02-31 12:30 +05:30', format)).toBeUndefined();
  expect(parseTemporalText('2026-05-11 12:60 +05:30', format)).toBeUndefined();
  expect(parseTemporalText('2026-05-11 12:30 +05:99', format)).toBeUndefined();
  expect(parseTemporalText('2026-05-11 +01:00 12:30', format)).toBeUndefined();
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
