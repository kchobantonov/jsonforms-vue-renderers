// @vitest-environment jsdom
import type { JsonSchema, TesterContext, UISchemaElement } from '@jsonforms/core';
import { mount } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { usePendingEdits } from '@chobantonov/jsonforms-vue-renderer-common';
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
import { useColorInput } from '../src/util/useColorInput';

it('settles a composed color that normalizes to the current value without a data write', async () => {
  const target = ref({ path: 'ink', data: '#abc', enabled: true });
  const commit = vi.fn();
  let field!: ReturnType<typeof useColorInput>;
  let pending!: ReturnType<typeof usePendingEdits>;
  const view = mount(
    defineComponent(() => {
      field = useColorInput(target, ref({ colorSaveFormat: 'hex3' }), commit, undefined);
      pending = usePendingEdits();
      return () => h('input', { ...field.textEvents, value: field.text.value });
    }),
    {
      global: {
        provide: { jsonforms: { i18n: { translate: (_key: string, message: string) => message } } },
      },
    },
  );
  const input = view.get('input');
  try {
    expect(field.error.value).toBe('');
    field.changeText('rgb(');
    expect(await pending.resolve()).toBe(false);
    expect(field.error.value).toBe('Enter a supported color.');
    field.changeText('#aabbcc80');
    expect(field.error.value).toMatch(/^Three-digit hex cannot store transparency/);
    await input.trigger('compositionstart');
    input.element.value = '#aabbcc';
    await input.trigger('input');
    expect(await pending.resolve()).toBe(false);
    await input.trigger('compositionend');
    expect(await pending.resolve()).toBe(true);
    expect(field.text.value).toBe('#abc');
    expect(commit).not.toHaveBeenCalled();
  } finally {
    view.unmount();
  }
});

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
