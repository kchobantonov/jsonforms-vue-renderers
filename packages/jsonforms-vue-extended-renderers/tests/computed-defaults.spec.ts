import { expect, it, vi } from 'vitest';
import dynamicDefaults from 'ajv-keywords/dist/definitions/dynamicDefaults.js';
import { createAjv } from '../src/core/validate';
import { runWithValidatorPolicy } from '../src/core/validatorPolicy';

const trust = (permission: unknown) => ({
  jsonformsExtended: { security: { allowScriptEvaluation: permission } },
});

function schemaFor(func: string) {
  return {
    type: 'object',
    dynamicDefaults: { title: { func: 'dynamic', args: { func, value: 'Generated' } } },
  };
}

it.each(['draft-07', 'draft-2020-12'] as const)(
  'isolates cached %s validators between permitted and denied evaluations',
  (dialect) => {
    const ajv = createAjv(undefined, undefined, dialect);
    const schema = schemaFor('({ value }) => value');
    const validate = ajv.compile(schema);
    const allowed = {};
    const denied = {};
    const report = vi.fn();

    expect(runWithValidatorPolicy(trust(true), () => validate(allowed), report)).toBe(true);
    expect(allowed).toEqual({ title: 'Generated' });
    expect(report).not.toHaveBeenCalled();
    for (const permission of [false, undefined, 'true']) {
      expect(
        runWithValidatorPolicy(trust(permission), () => ajv.validate(schema, denied), report),
      ).toBe(true);
      expect(Object.hasOwn(denied, 'title')).toBe(false);
    }
    expect(report).toHaveBeenCalledTimes(3);
    expect(report).toHaveBeenLastCalledWith(
      expect.objectContaining({ code: 'validator.scriptDisabled' }),
    );

    const value = { title: 'Kept' };
    expect(runWithValidatorPolicy(trust(false), () => validate(value), report)).toBe(true);
    expect(value).toEqual({ title: 'Kept' });
    expect(report).toHaveBeenCalledTimes(3);
  },
);

it('restores the caller policy after a nested denied invocation throws', () => {
  const report = vi.fn();
  const validate = createAjv().compile(schemaFor('() => "default"'));
  const denied = {};
  const restored = {};
  runWithValidatorPolicy(
    trust(true),
    () => {
      expect(() =>
        runWithValidatorPolicy(
          trust(false),
          () => {
            expect(validate(denied)).toBe(true);
            throw new Error('stop');
          },
          report,
        ),
      ).toThrow('stop');
      expect(validate(restored)).toBe(true);
    },
    report,
  );
  expect(denied).toEqual({});
  expect(restored).toEqual({ title: 'default' });
  expect(report).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ code: 'validator.scriptDisabled' }),
  );
});

it.each([
  'syntax error',
  '',
  '() => { throw new Error("provider error"); }',
  'async () => { throw new Error("async error"); }',
])('reports failures without assigning a default for %s', (source) => {
  const validate = createAjv().compile(schemaFor(source));
  const data = {};
  const report = vi.fn();
  expect(runWithValidatorPolicy(trust(false), () => validate(data), report)).toBe(true);
  expect(report).toHaveBeenLastCalledWith(
    expect.objectContaining({ code: 'validator.scriptDisabled' }),
  );
  expect(runWithValidatorPolicy(trust(true), () => validate(data), report)).toBe(true);
  expect(report).toHaveBeenLastCalledWith(
    expect.objectContaining({ code: 'validator.providerFailed' }),
  );
  expect(Object.hasOwn(data, 'title')).toBe(false);
});

it('continues assigning date, time, calendar and native plugin defaults without script permission', () => {
  const date = '2025-02-15T07:30:10.000';
  const validate = createAjv().compile({
    type: 'object',
    dynamicDefaults: {
      date: { func: 'date', args: { date, duration: 'P1D' } },
      time: { func: 'time', args: { date, duration: 'PT1H', op: 'substract' } },
      shifted: {
        func: 'date',
        args: { date, duration: 'P1D', op: 'subtract', format: 'YYYY/MM/DD' },
      },
      datetime: { func: 'datetime', args: { date } },
      month: { func: 'dateUnit', args: { date, unit: 'month' } },
      random: { func: 'randomint', args: { max: 1 } },
      invalid: { func: 'date', args: { date: 'invalid' } },
    },
  });
  const data = {};
  const report = vi.fn();
  expect(runWithValidatorPolicy(trust(false), () => validate(data), report)).toBe(true);
  expect(data).toEqual({
    date: '2025-02-16',
    time: '06:30:10.000',
    shifted: '2025/02/14',
    datetime: date,
    month: 1,
    random: 0,
  });
  expect(report).not.toHaveBeenCalled();
});

it('keeps renderer providers local to their validator', () => {
  const builtin = dynamicDefaults.DEFAULTS.date;
  const ajv = createAjv();
  const validate = ajv.compile({
    type: 'object',
    dynamicDefaults: { day: { func: 'date', args: { date: '2025-02-15' } } },
  });
  const data = {};
  expect(validate(data)).toBe(true);
  expect(data).toEqual({ day: '2025-02-15' });
  expect(dynamicDefaults.DEFAULTS.date).toBe(builtin);
});

it.each(['draft-07', 'draft-2020-12'] as const)(
  'validates computed properties on the first %s pass',
  (dialect) => {
    const ajv = createAjv(undefined, undefined, dialect);
    const schema = {
      type: 'object',
      required: ['day'],
      minProperties: 1,
      properties: { day: { type: 'string', minLength: 10 } },
      dynamicDefaults: { day: { func: 'date', args: { date: '2025-02-15' } } },
    };
    const data = {};
    expect(ajv.validate(schema, data)).toBe(true);
    expect(data).toEqual({ day: '2025-02-15' });
    const invalid = {};
    expect(
      ajv.validate(
        { ...schema, maxProperties: 0, properties: { day: { type: 'integer' } } },
        invalid,
      ),
    ).toBe(false);
    expect(ajv.errors?.map(({ keyword }) => keyword).sort()).toEqual(['maxProperties', 'type']);
    expect(invalid).toEqual(data);
  },
);

it('uses the date of validation when a cached validator initializes a new value', () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date(2025, 11, 31, 10));
    const validate = createAjv().compile({
      type: 'object',
      dynamicDefaults: {
        day: { func: 'date', args: { duration: 'P1D' } },
        time: { func: 'time', args: {} },
        year: { func: 'dateUnit', args: { unit: 'year' } },
      },
    });

    vi.setSystemTime(new Date(2026, 0, 1, 11));
    const first = {};
    expect(validate(first)).toBe(true);
    const firstTime = new Date().toISOString().slice(11);
    expect(first).toEqual({ day: '2026-01-02', time: firstTime, year: 2026 });

    vi.setSystemTime(new Date(2026, 0, 2, 12));
    const second = {};
    expect(validate(second)).toBe(true);
    expect(second).toEqual({
      day: '2026-01-03',
      time: new Date().toISOString().slice(11),
      year: 2026,
    });
    expect(validate(first)).toBe(true);
    expect(first).toEqual({ day: '2026-01-02', time: firstTime, year: 2026 });
  } finally {
    vi.useRealTimers();
  }
});

it('assigns a default to a missing own property with a name shared by the prototype', () => {
  const validate = createAjv().compile({
    type: 'object',
    dynamicDefaults: { toString: { func: 'date', args: { date: '2025-02-15' } } },
  });
  const data = {};
  expect(validate(data)).toBe(true);
  expect(Object.hasOwn(data, 'toString')).toBe(true);
  expect(data).toEqual({ toString: '2025-02-15' });
  const existing = { toString: 'Kept' };
  expect(validate(existing)).toBe(true);
  expect(existing).toEqual({ toString: 'Kept' });
});

it('reports an unavailable browser provider without making the form invalid', () => {
  const validate = createAjv().compile({
    type: 'object',
    dynamicDefaults: { URL: { func: 'searchParams', args: { param: 'title' } } },
  });
  const data = {};
  const report = vi.fn();
  expect(runWithValidatorPolicy({}, () => validate(data), report)).toBe(true);
  expect(data).toEqual({});
  expect(report).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ code: 'validator.providerUnavailable' }),
  );
});

it('honors the Ajv useDefaults option for empty values and disabled assignment', () => {
  const schema = schemaFor('() => "generated"');
  const off = createAjv(undefined, { useDefaults: false }).compile(schema);
  const empty = createAjv(undefined, { useDefaults: 'empty' }).compile(schema);
  const model = { title: '' };
  const report = vi.fn();
  expect(runWithValidatorPolicy(trust(true), () => off(model), report)).toBe(true);
  expect(model.title).toBe('');
  expect(runWithValidatorPolicy(trust(false), () => empty(model), report)).toBe(true);
  expect(model.title).toBe('');
  expect(runWithValidatorPolicy(trust(true), () => empty(model), report)).toBe(true);
  expect(model.title).toBe('generated');
  expect(report).toHaveBeenCalledTimes(1);
});
