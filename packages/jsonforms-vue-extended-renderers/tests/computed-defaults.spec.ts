import { expect, it, vi } from 'vitest';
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
    datetime: date,
    month: 1,
    random: 0,
  });
  expect(report).not.toHaveBeenCalled();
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
