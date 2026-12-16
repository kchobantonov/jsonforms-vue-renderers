import type { JsonFormsI18nState } from '@jsonforms/core';
import type { AnySchema } from 'ajv';
import { ref } from 'vue';
import { expect, it, vi } from 'vitest';
import { createAjv } from '../src/core/validate';
import { createTranslator } from '../src/i18n/i18n';

it('updates retained default errors without validating or applying defaults again', () => {
  const i18n = ref<JsonFormsI18nState>({ locale: 'en' });
  const visit = vi.fn(() => true);
  const ajv = createAjv(i18n);
  ajv.addKeyword({ keyword: 'trackValidation', validate: visit });
  const validate = ajv.compile({
    type: 'object',
    trackValidation: true,
    required: ['email'],
    properties: { status: { type: 'string', default: 'draft' } },
  });
  const data: Record<string, unknown> = {};
  expect(validate(data)).toBe(false);
  const error = validate.errors![0]!;
  expect(error.message).toContain('must have required property');
  expect(data.status).toBe('draft');
  delete data.status;

  i18n.value = { locale: 'bg-BG' };
  expect(error.message).toBe('полето е задължително');
  i18n.value = { locale: 'de-DE' };
  expect(error.message).toContain('das erforderliche Attribut email');
  i18n.value = { locale: 'invalid-locale' };
  expect(error.message).toContain('must have required property');
  expect(error).toMatchObject({
    keyword: 'required',
    instancePath: '',
    params: { missingProperty: 'email' },
  });
  expect(visit).toHaveBeenCalledTimes(1);
  expect(data).toEqual({});

  expect(validate({ email: 'a@example.com' })).toBe(true);
  expect(validate.errors).toBeNull();
});

it('localizes retained errors using the matching regional locale regardless of spelling', () => {
  const i18n = ref<JsonFormsI18nState>({ locale: 'en' });
  const validate = createAjv(i18n).compile({ type: 'string', format: 'email' });
  expect(validate('invalid')).toBe(false);
  const error = validate.errors![0];
  i18n.value = { locale: 'pt_br' };
  expect(error.message).toBe('deve corresponder ao formato "email"');
  i18n.value = { locale: 'ZH-tw' };
  expect(error.message).toBe('應該要符合email格式');
  i18n.value = { locale: 'zh-CN' };
  expect(error.message).toBe('应当匹配格式 "email"');
});

it('keeps authored text on its original errors and updates translations and parameters', () => {
  const i18n = ref<JsonFormsI18nState>({ locale: 'en' });
  const validate = createAjv(i18n).compile({
    type: 'object',
    properties: {
      profile: {
        type: 'object',
        required: ['username'],
        properties: { code: { type: 'string', minLength: 3 } },
        errorMessage: {
          required: { username: 'Username needed' },
          properties: { code: 'Code needed' },
        },
      },
    },
  });
  expect(validate({ profile: { code: 'X' } })).toBe(false);
  const errors = validate.errors!;
  expect(errors).toEqual([
    expect.objectContaining({
      message: 'Username needed',
      keyword: 'required',
      instancePath: '/profile',
      params: { missingProperty: 'username' },
    }),
    expect.objectContaining({
      message: 'Code needed',
      keyword: 'minLength',
      instancePath: '/profile/code',
      params: { limit: 3 },
    }),
  ]);
  expect(errors.every((error) => !('emUsed' in error))).toBe(true);
  const catalog = {
    bg: {
      'error.errorMessage.Username needed': 'Въведете име.',
      'error.errorMessage.Code needed': 'Въведете поне {limit} знака.',
    },
  };
  i18n.value = { locale: 'bg-BG', translate: createTranslator('bg-BG', catalog) };
  expect(errors.map(({ message }) => message)).toEqual(['Въведете име.', 'Въведете поне 3 знака.']);
  expect(JSON.parse(JSON.stringify(errors))[1].message).toBe('Въведете поне 3 знака.');
  i18n.value = { locale: 'fr', translate: () => undefined };
  expect(errors.map(({ message }) => message)).toEqual(['Username needed', 'Code needed']);
});

const constraints: Array<{ keyword: string; schema: AnySchema; data: unknown; message: string }> = [
  {
    keyword: 'additionalProperties',
    schema: { type: 'object', additionalProperties: false },
    data: { extra: true },
    message: 'не трябва да има допълнителни полета',
  },
  {
    keyword: 'anyOf',
    schema: { anyOf: [{ type: 'string' }, { type: 'number' }] },
    data: false,
    message: 'трябва да съответства на схема в "anyOf"',
  },
  {
    keyword: 'const',
    schema: { const: false },
    data: true,
    message: 'трябва да бъде равно на константа',
  },
  {
    keyword: 'contains',
    schema: { type: 'array', contains: { type: 'string' } },
    data: [1],
    message: 'трябва да съдържа валиден елемент',
  },
  {
    keyword: 'enum',
    schema: { enum: ['red', 'blue'] },
    data: 'green',
    message: 'трябва да бъде равно на едно от разрешените стойности',
  },
  { keyword: 'false schema', schema: false, data: null, message: 'схемата е равна на false' },
  {
    keyword: 'format',
    schema: { type: 'string', format: 'email' },
    data: 'invalid',
    message: 'трябва да съответства на формата "email"',
  },
  {
    keyword: 'formatMaximum',
    schema: { type: 'string', format: 'date', formatMaximum: '2026-03-20' },
    data: '2026-03-21',
    message: 'трябва да бъде <= 2026-03-20',
  },
  {
    keyword: 'formatExclusiveMinimum',
    schema: { type: 'string', format: 'date', formatExclusiveMinimum: '2026-03-20' },
    data: '2026-03-20',
    message: 'трябва да бъде > 2026-03-20',
  },
  {
    keyword: 'if',
    schema: {
      type: 'object',
      if: { properties: { billing: { const: 'company' } }, required: ['billing'] },
      // oxlint-disable-next-line unicorn/no-thenable -- JSON Schema conditional branch
      then: { required: ['taxId'] },
    },
    data: { billing: 'company' },
    message: 'трябва да съответства на схемата "then"',
  },
  {
    keyword: 'maximum',
    schema: { type: 'number', maximum: 4 },
    data: 5,
    message: 'трябва да бъде <= 4',
  },
  {
    keyword: 'maxItems',
    schema: { type: 'array', maxItems: 1 },
    data: [1, 2],
    message: 'не трябва да има повече от 1 елемент',
  },
  {
    keyword: 'maxLength',
    schema: { type: 'string', maxLength: 2 },
    data: 'long',
    message: 'не трябва да бъде по-дълго от 2 символа',
  },
  {
    keyword: 'maxProperties',
    schema: { type: 'object', maxProperties: 1 },
    data: { a: 1, b: 2 },
    message: 'не трябва да има повече от 1 поле',
  },
  {
    keyword: 'minimum',
    schema: { type: 'number', minimum: 4 },
    data: 3,
    message: 'трябва да бъде >= 4',
  },
  {
    keyword: 'minItems',
    schema: { type: 'array', minItems: 2 },
    data: [],
    message: 'не трябва да има по-малко от 2 елемента',
  },
  {
    keyword: 'minLength',
    schema: { type: 'string', minLength: 1 },
    data: '',
    message: 'не трябва да бъде по-късо от 1 символ',
  },
  {
    keyword: 'minProperties',
    schema: { type: 'object', minProperties: 2 },
    data: {},
    message: 'не трябва да има по-малко от 2 полета',
  },
  {
    keyword: 'multipleOf',
    schema: { type: 'number', multipleOf: 2 },
    data: 3,
    message: 'трябва да бъде кратно на 2',
  },
  {
    keyword: 'not',
    schema: { not: { type: 'string' } },
    data: '',
    message: 'не трябва да бъде валидно съгласно схемата в "not"',
  },
  {
    keyword: 'oneOf',
    schema: { oneOf: [{ type: 'number' }, { type: 'integer' }] },
    data: 3,
    message: 'трябва да съответства точно на една схема в "oneOf"',
  },
  {
    keyword: 'pattern',
    schema: { type: 'string', pattern: '^A' },
    data: 'B',
    message: 'трябва да съответства на шаблон "^A"',
  },
  {
    keyword: 'propertyNames',
    schema: { type: 'object', propertyNames: { pattern: '^a' } },
    data: { b: 2 },
    message: 'името на полето е невалидно',
  },
  { keyword: 'type', schema: { type: 'string' }, data: 1, message: 'трябва да бъде string' },
];

it.each(constraints)(
  'localizes $keyword in a Bulgarian locale variant',
  ({ keyword, schema, data, message }) => {
    const i18n = ref<JsonFormsI18nState>({ locale: 'BG_bg' });
    const validate = createAjv(i18n).compile(schema);
    expect(validate(data)).toBe(false);
    expect(validate.errors).toContainEqual(expect.objectContaining({ keyword, message }));
  },
);

it('preserves the draft 2020-12 error paths and localizes unevaluated items and fields', () => {
  const ajv = createAjv(ref({ locale: 'bg' }), undefined, 'draft-2020-12');
  const validate = ajv.compile({
    type: 'object',
    properties: {
      rows: { type: 'array', prefixItems: [{ type: 'string' }], unevaluatedItems: false },
    },
    unevaluatedProperties: false,
  });
  expect(validate({ rows: ['first', 2], extra: true })).toBe(false);
  expect(validate.errors).toEqual([
    expect.objectContaining({
      keyword: 'unevaluatedItems',
      instancePath: '/rows',
      message: 'не трябва да има повече от 1 елемент',
    }),
    expect.objectContaining({
      keyword: 'unevaluatedProperties',
      instancePath: '',
      message: 'не трябва да има непроверени полета',
    }),
  ]);
});

it('localizes the dependent fields and keeps the missing-property detail in draft 2020-12', () => {
  const validate = createAjv(ref({ locale: 'bg' }), undefined, 'draft-2020-12').compile({
    type: 'object',
    dependentRequired: { billing: ['company', 'taxId'] },
  });
  expect(validate({ billing: 'company', company: 'Example' })).toBe(false);
  expect(validate.errors).toEqual([
    expect.objectContaining({
      keyword: 'dependentRequired',
      message: 'трябва да има полета company, taxId когато полето billing е налично',
      params: expect.objectContaining({ property: 'billing', missingProperty: 'taxId' }),
    }),
  ]);
});
