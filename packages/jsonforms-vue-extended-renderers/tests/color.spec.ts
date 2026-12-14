import type { JsonSchema, TesterContext, UISchemaElement } from '@jsonforms/core';
import { describe, expect, it } from 'vitest';
import {
  colorCellTester,
  colorControlTester,
  createColorCommitter,
  isColor,
  parseColor,
  sanitizeColorValue,
  serializeColor,
  toColorInputValue,
} from '../src/core/color';
import { createAjv } from '../src/core/validate';

const uischema = { type: 'Control', scope: '#/properties/color' } as UISchemaElement;
const context = { rootSchema: {} } as TesterContext;

describe('color helpers', () => {
  it('recognizes the supported 3, 6, and 8 digit hex values', () => {
    expect(isColor('#abc')).toBe(true);
    expect(isColor('#123456')).toBe(true);
    expect(isColor('#12345680')).toBe(true);
    expect(isColor('#abcd')).toBe(false);
    expect(isColor('123456')).toBe(false);
  });

  it('maps stored colors to native color input values', () => {
    expect(toColorInputValue('#abc')).toBe('#aabbcc');
    expect(toColorInputValue('#12345680')).toBe('#123456');
    expect(toColorInputValue(undefined)).toBe('#000000');
  });

  it('sanitizes arbitrary text without preventing incomplete edits', () => {
    expect(sanitizeColorValue('abz12Gf!3456789')).toBe('#ab12f345');
    expect(sanitizeColorValue('#')).toBe('#');
    expect(sanitizeColorValue('')).toBe('');
  });

  it('selects color controls and cells over ordinary string renderers', () => {
    const colorSchema = { type: 'string', format: 'color' } as JsonSchema;
    const stringSchema = { type: 'string' } as JsonSchema;
    expect(colorControlTester(uischema, colorSchema, context)).toBe(2);
    expect(colorCellTester(uischema, colorSchema, context)).toBe(2);
    expect(colorControlTester(uischema, stringSchema, context)).toBe(-1);
    expect(colorCellTester(uischema, stringSchema, context)).toBe(-1);
    const requested = { ...uischema, options: { format: 'color' } };
    expect(colorControlTester(requested, stringSchema, context)).toBe(2);
    expect(colorCellTester(requested, stringSchema, context)).toBe(2);
  });

  it('debounces picker updates and can flush the pending value', () => {
    const values: string[] = [];
    const committer = createColorCommitter((value) => values.push(value), 10_000);
    committer.schedule('#111111');
    committer.schedule('#222222');
    committer.flush();
    expect(values).toEqual(['#222222']);
    committer.cancel();
  });

  it.each([
    ['rgba(0, 255, 0, 50%)', 'rgb', 'rgba(0, 255, 0, 0.5)'],
    ['hsl(120, 100%, 50%)', 'hex', '#00ff00'],
    ['hsb(-240, 100%, 100%)', 'hsb', 'hsb(120, 100%, 100%)'],
    ['#ed5050', 'hex3', '#e55'],
    ['#ed505080', 'hex3', undefined],
    ['hsba(0,100%,100%,25%)', 'hex', '#ff000040'],
  ] as const)('serializes %s in %s', (input, format, expected) => {
    expect(serializeColor(parseColor(input)!, format)).toBe(expected);
  });

  it.each([
    'rgb(1.5, 0, 0)',
    'rgb(256, 0, 0)',
    'red',
    'hsl(0, 110%, 50%)',
    'rgba(1,2,3,1.1)',
    '#842f',
  ])('rejects %s in the parser and schema validator', (input) => {
    expect(parseColor(input)).toBeUndefined();
    const validate = createAjv().compile({ type: 'string', format: 'color' });
    expect(validate(input)).toBe(false);
    expect(validate('hsb(180, 50%, 100%)')).toBe(true);
  });
});
