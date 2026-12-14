import { describe, expect, it } from 'vitest';
import {
  numericBoundViolation,
  numericStep,
  parseNumericInput,
  stepNumericText,
} from '@chobantonov/jsonforms-vue-renderer-common';

describe('numeric storage policy', () => {
  it.each([
    ['-0.1000', -0.1],
    ['1e3', 1000],
    ['+42.', 42],
    ['-9007199254740991', -9007199254740991],
    ['1e-308', 1e-308],
  ])('accepts round-trip decimal text %s', (text, value) => {
    expect(parseNumericInput(text, false)).toEqual({ kind: 'value', value });
  });

  it.each([
    ['-', 'incomplete'],
    ['1e-', 'incomplete'],
    ['0x12', 'incomplete'],
    ['1.5kg', 'incomplete'],
    ['1e309', 'finite'],
    ['1e-999', 'precision'],
    ['0.10000000000000001', 'precision'],
    ['9007199254740993', 'precision'],
  ])('rejects %s as %s', (text, reason) => {
    expect(parseNumericInput(text, false)).toEqual({ kind: 'invalid', reason });
  });

  it('separates a deliberate clear from an invalid integer value', () => {
    expect(parseNumericInput(' ', true)).toEqual({ kind: 'empty' });
    expect(parseNumericInput('1.9', true)).toEqual({ kind: 'invalid', reason: 'integer' });
  });

  it('resolves the step without replacing schema validation', () => {
    expect(numericStep({ multipleOf: 0.25 }, undefined, false)).toEqual({
      invalid: false,
      value: 0.25,
    });
    expect(numericStep({ multipleOf: 0.25 }, undefined, true)).toEqual({
      invalid: false,
      value: 1,
    });
    expect(numericStep({ multipleOf: 4 }, 0.5, true)).toEqual({ invalid: true, value: 4 });
    expect(numericStep({ multipleOf: 4 }, 3, true)).toEqual({ invalid: false, value: 3 });
    expect(numericStep({}, 0, false)).toEqual({ invalid: true, value: 0.1 });
    expect(stepNumericText(0.1, 0.2)).toBe('0.3');
    expect(stepNumericText(-1.2, 0.4)).toBe('-0.8');
  });

  it('applies the tighter bound and respects both exclusive dialects', () => {
    expect(numericBoundViolation({ minimum: 1, exclusiveMinimum: 2 }, 2, 3)).toEqual({
      key: 'exclusiveMinimum',
      limit: 2,
    });
    expect(numericBoundViolation({ maximum: 10, exclusiveMaximum: true }, 10, 9)).toEqual({
      key: 'exclusiveMaximum',
      limit: 10,
    });
    expect(numericBoundViolation({ maximum: 10, exclusiveMaximum: 20 }, 11, 9)).toEqual({
      key: 'maximum',
      limit: 10,
    });
    expect(numericBoundViolation({ maximum: 10 }, 11, 12)).toBeUndefined();
    expect(numericBoundViolation({ minimum: 10 }, 4, 4)).toEqual({ key: 'minimum', limit: 10 });
  });
});
