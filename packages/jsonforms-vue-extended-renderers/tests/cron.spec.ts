import data from '@chobantonov/jsonforms-extended-spec/examples/cron-control/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/cron-control/schema.json';
import { describe, expect, it } from 'vite-plus/test';
import {
  CRON_FIELDS,
  FIELD_RANGE,
  cronProblem,
  fieldsForPeriod,
  formatField,
  joinCron,
  parseField,
  periodOf,
  sameExpression,
  splitCron,
  standDown,
  withTimeDefaults,
} from '../src/core/cron';
import { createAjv, type SchemaDialect } from '../src/core/validate';

describe('six-field schedule expressions', () => {
  it.each([
    ['*/6', 'hour', [0, 6, 12, 18]],
    ['10/20', 'minute', [10, 30, 50]],
    ['9-17/4', 'hour', [9, 13, 17]],
    ['1,5-7,20', 'dayOfMonth', [1, 5, 6, 7, 20]],
    ['mon-fri', 'dayOfWeek', [1, 2, 3, 4, 5]],
    ['1-7', 'dayOfWeek', [0, 1, 2, 3, 4, 5, 6]],
    ['0,7', 'dayOfWeek', [0]],
    ['7/2', 'dayOfWeek', [0]],
    ['JAN,DEC', 'month', [1, 12]],
    ['?/3', 'dayOfWeek', [0, 3, 6]],
  ] as const)('reads %s in %s as a set', (expression, field, expected) => {
    expect(parseField(expression, field)).toEqual(expected);
  });

  it.each([
    ['0 0 23 L * ?', 'L', 'dayOfMonth'],
    ['0 0 23 LW * ?', 'LW', 'dayOfMonth'],
    ['0 0 23 L-3 * ?', 'L-3', 'dayOfMonth'],
    ['0 0 23 15W * ?', '15W', 'dayOfMonth'],
    ['0 0 23 ? * FRI#2', 'FRI#2', 'dayOfWeek'],
    ['0 0 23 ? * 7L', '7L', 'dayOfWeek'],
    ['0 0 23 ? * FRI-MON', 'FRI-MON', 'dayOfWeek'],
  ] as const)(
    'retains syntax that the value list cannot represent: %s',
    (expression, token, field) => {
      expect(cronProblem(expression)).toBeUndefined();
      expect(parseField(token, field)).toBeUndefined();
    },
  );

  it.each([
    ['@reboot', 'sixFields'],
    ['__proto__', 'sixFields'],
    ['0 9 * * *', 'sixFields'],
    ['0 0 9 * * * 2030', 'sixFields'],
    ['0/0 0 9 * * *', 'second'],
    ['0 ? 9 * * *', 'minute'],
    ['0 0 25 * * *', 'hour'],
    ['0 0 10-9 * * *', 'hour'],
    ['0 0 9 0 * *', 'dayOfMonth'],
    ['0 0 9 * 13 *', 'month'],
    ['0 0 9 ? * FRI#6', 'dayOfWeek'],
  ])('identifies the invalid part of %s', (expression, reason) => {
    expect(cronProblem(expression)).toBe(reason);
  });

  it('round-trips individual values and writes exact compact sets', () => {
    for (const field of CRON_FIELDS) {
      const [low, high] = FIELD_RANGE[field];
      for (let value = low; value <= high; value += 1) {
        expect(parseField(formatField([value], field), field)).toEqual([value]);
      }
    }
    expect(formatField([1, 2], 'hour')).toBe('1,2');
    expect(formatField([0, 15, 30], 'minute')).toBe('0,15,30');
    expect(formatField([5, 20, 35, 50], 'minute')).toBe('5/15');
    expect(formatField([0, 15, 30, 45], 'minute')).toBe('*/15');
    expect(formatField([1, 2, 3, 4, 5], 'dayOfWeek')).toBe('MON-FRI');
    expect(formatField([0, 2, 4, 6], 'dayOfWeek')).toBe('SUN,TUE,THU,SAT');
    expect(formatField([], 'hour')).toBe('*');
  });

  it('compares aliases and equivalent fields without serializing the original', () => {
    expect(sameExpression(' @DAILY ', '0 0 0 * * *')).toBe(true);
    expect(sameExpression('0 0/15 * * * *', '0 */15 * * * *')).toBe(true);
    expect(sameExpression('0 0 23 L * ?', '0 0 23 31 * *')).toBe(false);
    expect(sameExpression('0 0 23 L * ?', '0 0 23 L * *')).toBe(true);
    expect(sameExpression('', '0 0 0 * * *')).toBe(false);
  });

  it('changes the period lens without inventing day or month constraints', () => {
    expect(periodOf(splitCron('10 * * * * *')!)).toBe('minute');
    expect(periodOf(splitCron('@hourly')!)).toBe('hour');
    expect(periodOf(splitCron('@weekly')!)).toBe('week');
    expect(periodOf(splitCron('@yearly')!)).toBe('year');
    expect(fieldsForPeriod('week')).toEqual(['dayOfWeek', 'hour', 'minute', 'second']);
    expect(fieldsForPeriod('second')).toEqual([]);
    expect(joinCron(standDown(splitCron('@yearly')!, 'day'))).toBe('0 0 0 * * *');
    expect(joinCron(withTimeDefaults(splitCron('* * 9 * * *')!, 'hour'))).toBe('0 0 9 * * *');
    expect(joinCron(withTimeDefaults(splitCron('* 15 9 ? JAN MON')!, 'month'))).toBe(
      '0 15 9 ? JAN MON',
    );
  });

  it.each<SchemaDialect>(['draft-07', 'draft-2020-12'])(
    'validates the authored example using the %s profile',
    (dialect) => {
      const validate = createAjv(undefined, undefined, dialect).compile(
        dialect === 'draft-2020-12'
          ? { ...schema, $schema: 'https://json-schema.org/draft/2020-12/schema' }
          : schema,
      );
      expect(validate(data)).toBe(false);
      expect(
        validate.errors?.map(({ instancePath, keyword, params }) => ({
          instancePath,
          keyword,
          params,
        })),
      ).toEqual([
        { instancePath: '/rejected/unixFiveField', keyword: 'format', params: { format: 'cron' } },
        {
          instancePath: '/rejected/quartzSevenField',
          keyword: 'format',
          params: { format: 'cron' },
        },
      ]);
    },
  );
});
