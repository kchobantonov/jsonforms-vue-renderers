import type { JsonSchema, TesterContext, UISchemaElement } from '@jsonforms/core';
import { describe, expect, it } from 'vitest';
import {
  colorCellTester,
  colorControlTester,
  createColorCommitter,
  isColor,
  sanitizeColorValue,
  toColorInputValue,
} from '../src/core/color';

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
});
