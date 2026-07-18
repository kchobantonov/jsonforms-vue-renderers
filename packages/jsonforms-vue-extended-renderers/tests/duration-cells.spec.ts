import type { ControlElement, JsonSchema, TesterContext } from '@jsonforms/core';
import { describe, expect, it } from 'vitest';
import { durationCellTester } from '../src/core/types';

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
});
