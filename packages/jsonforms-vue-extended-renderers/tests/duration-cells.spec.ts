import temporalData from '@chobantonov/jsonforms-extended-spec/examples/temporal-controls/data.json';
import temporalSchema from '@chobantonov/jsonforms-extended-spec/examples/temporal-controls/schema.json';
import type { ControlElement, JsonSchema, TesterContext } from '@jsonforms/core';
import { describe, expect, it } from 'vitest';
import { durationCellTester } from '../src/core/types';
import { createAjv } from '../src/core/validate';
import {
  durationCompletions,
  emptyDurationParts,
  formatDurationParts,
  parseDuration,
} from '../src/util/duration';

const uischema: ControlElement = {
  type: 'Control',
  scope: '#',
};
const durationSchema: JsonSchema = {
  type: 'string',
  format: 'duration',
};
const stringSchema: JsonSchema = {
  type: 'string',
};
const context: TesterContext = {
  rootSchema: durationSchema,
  config: {},
};

describe('duration cell tester', () => {
  it('outranks the generic string cell for duration schemas', () => {
    expect(durationCellTester(uischema, durationSchema, context)).toBe(4);
  });

  it('does not match plain strings', () => {
    expect(
      durationCellTester(uischema, stringSchema, {
        ...context,
        rootSchema: stringSchema,
      }),
    ).toBe(-1);
  });

  it('accepts a presentation-only duration option on a string', () => {
    const options = { format: 'duration' };
    expect(durationCellTester({ ...uischema, options }, stringSchema, context)).toBe(4);
    expect(durationCellTester({ ...uischema, options }, { type: 'number' }, context)).toBe(-1);
  });
});

describe('duration syntax', () => {
  it.each(['P0W', 'P0000W', 'PT0090M', 'P48M120DT25H90M60S', 'PT9007199254740991S'])(
    'accepts %s as an exact duration',
    (text) => expect(parseDuration(text)).toBeDefined(),
  );

  it.each(['P', 'PT', 'P1DT', 'P1WT2H', 'PT1.5H', 'PT-1H', 'PT9007199254740992S'])(
    'holds %s as an invalid or unfinished draft',
    (text) => expect(parseDuration(text)).toBeUndefined(),
  );

  it('only suggests valid suffixes without changing the entered quantity', () => {
    expect(durationCompletions('PT0090')).toEqual(['PT0090M', 'PT0090H', 'PT0090S']);
    expect(durationCompletions('PT1S05')).toEqual([]);
  });

  it('retains explicitly entered units and writes edited zero in its canonical form', () => {
    expect(parseDuration('PT00H90M')?.units).toEqual(['hours', 'minutes']);
    expect(formatDurationParts(emptyDurationParts(), true)).toBe('P0D');
  });
});

it('compiles the published temporal example and validates a relative date bound', () => {
  const validate = createAjv().compile(temporalSchema);
  const data = structuredClone(temporalData);
  validate(data);
  const isBookingBound = ({ keyword, instancePath }: { keyword: string; instancePath: string }) =>
    keyword === 'formatMinimum' && instancePath === '/composed/bookingPeriod/to';
  expect(validate.errors?.some(isBookingBound) ?? false).toBe(false);
  data.composed.bookingPeriod.to = '2026-09-30';
  expect(validate(data)).toBe(false);
  expect(validate.errors?.some(isBookingBound)).toBe(true);
});
