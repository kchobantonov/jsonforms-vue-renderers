import { defaultErrorTranslator } from '@jsonforms/core';
import { expect, it } from 'vitest';
import { createTranslator } from '../src/i18n/i18n';

it('uses AJV parameters in both locales through JSON Forms error translation', () => {
  const catalogs = {
    en: { 'error.minimum': 'Enter {limit} or more.' },
    bg: { error: { minimum: 'Въведете {limit} или повече.' } },
  };
  const error = {
    keyword: 'minimum',
    params: { limit: 0 },
    message: 'must be >= 0',
    instancePath: '/entry/1',
    schemaPath: '#/items/1/minimum',
  };
  expect(defaultErrorTranslator(error, createTranslator('en', catalogs))).toBe('Enter 0 or more.');
  expect(defaultErrorTranslator(error, createTranslator('bg-BG', catalogs))).toBe(
    'Въведете 0 или повече.',
  );
});

it('looks up each key in locale order and preserves misses and empty translations', () => {
  const translate = createTranslator('bg-BG', {
    'bg-BG': { exact: 'Регион', blank: '' },
    bg: { base: 'Език', blank: 'Не' },
    en: { default: 'English' },
  });
  expect(translate('exact')).toBe('Регион');
  expect(translate('base')).toBe('Език');
  expect(translate('default')).toBe('English');
  expect(translate('blank', 'Fallback')).toBe('');
  expect(translate('missing')).toBeUndefined();
  expect(translate('missing', 'Fallback')).toBe('Fallback');
});

it('tries equivalent regional catalog keys before the base locale', () => {
  const catalogs = {
    'pt-BR': { title: 'Cadastro', blank: '' },
    'pt-br': { action: 'Enviar' },
    pt: { title: 'Registo', back: 'Voltar' },
    en: { title: 'Registration', reset: 'Reset' },
  };
  const translate = createTranslator('pt_br', catalogs);
  expect(translate('title')).toBe('Cadastro');
  expect(translate('action')).toBe('Enviar');
  expect(translate('blank', 'Fallback')).toBe('');
  expect(translate('back')).toBe('Voltar');
  expect(translate('reset')).toBe('Reset');
});

it('substitutes scalar values once in both catalog placeholder styles', () => {
  const translate = createTranslator('en', {
    en: { example: '{limit} / ${size.text} / {flag} / {missing} / {constructor}' },
  });
  expect(
    translate('example', undefined, {
      limit: 0,
      size: { text: '{flag}' },
      flag: false,
      error: { params: { limit: 5 } },
    }),
  ).toBe('0 / {flag} / false / {missing} / {constructor}');
});
