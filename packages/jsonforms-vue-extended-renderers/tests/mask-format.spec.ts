import { expect, it } from 'vitest';
import {
  createMaskFormat,
  createTemporalMaskFormat,
} from '@chobantonov/jsonforms-vue-renderer-common';

it('keeps unrepresentable incoming data and formats partial new input', () => {
  const mask = createMaskFormat({ mask: '###-###' })!;
  expect(mask.display('482913')).toBe('482-913');
  expect(mask.display('PENDING-REVIEW')).toBe('PENDING-REVIEW');
  expect(mask.edit('98x76', 5)).toEqual({ text: '987-6', caret: 5 });
  expect(mask.stored('987-6')).toBe('9876');
  expect(mask.edit('9876', 3, 'deleteContentBackward')).toEqual({ text: '987-6', caret: 3 });
});

it('keeps literals in the stored representation when requested', () => {
  const mask = createMaskFormat({ mask: '+1 (###) ###-####', returnMaskedValue: true })!;
  expect(mask.stored('5035550199')).toBe('+1 (503) 555-0199');
  expect(mask.display('5035550199')).toBe('5035550199');
  expect(mask.stored('')).toBe('');
});

it('supports alternatives, Unicode tokens and legacy custom token definitions', () => {
  const account = createMaskFormat({ mask: ['#### ####', '#### #### ####'] })!;
  expect(account.display('12345678')).toBe('1234 5678');
  expect(account.display('123456789012')).toBe('1234 5678 9012');
  const bay = createMaskFormat({ mask: 'AAAA', tokens: { A: { pattern: '\\p{L}' } } })!;
  expect(bay.stored('É2té')).toBe('Été');
  const deck = createMaskFormat({ mask: 'D-##', maskReplacers: { D: '[A-C]' } })!;
  expect(deck.display('B49')).toBe('B-49');
});

it('reports invalid tokens and treats boolean options as ordinary text', () => {
  expect(createMaskFormat({ mask: true })).toBeUndefined();
  expect(createMaskFormat({ mask: false })).toBeUndefined();
  const mask = createMaskFormat({ mask: '###', tokens: { '#': '[' } })!;
  expect(mask.invalid).toBe(true);
  expect(mask.stored('keep the text')).toBe('keep the text');
});

it('supports eager and reversed processing without giving an empty value literals', () => {
  const eager = createMaskFormat({ mask: '##-##', eager: true })!;
  expect(eager.display('12')).toBe('12-');
  expect(eager.display('')).toBe('');
  const reversed = createMaskFormat({ mask: '##-##', reversed: true })!;
  expect(reversed.display('123')).toBe('1-23');
});

it('formats compact temporal edits and leaves unmatched text for correction', () => {
  const clock = createTemporalMaskFormat({ mask: '##:##' });
  expect(clock.edit('0950', 4)).toEqual({ text: '09:50', caret: 5 });
  expect(clock.edit('095', 3)).toEqual({ text: '09:5', caret: 4 });
  expect(clock.edit('09:503', 6)).toEqual({ text: '09:503', caret: 6 });
  expect(clock.edit('09/50', 5)).toEqual({ text: '09/50', caret: 5 });
  expect(clock.edit('未完成', 3)).toEqual({ text: '未完成', caret: 3 });
  expect(clock.edit('', 0, 'deleteContentBackward')).toEqual({ text: '', caret: 0 });
});
