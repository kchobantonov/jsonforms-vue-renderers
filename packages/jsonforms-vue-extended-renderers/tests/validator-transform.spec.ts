import { expect, it } from 'vitest';
import { createAjv, type SchemaDialect } from '../src/core/validate';

it.each<SchemaDialect>(['draft-07', 'draft-2020-12'])(
  'normalizes authored string values before validating const and enum in %s',
  (dialect) => {
    const ajv = createAjv(undefined, undefined, dialect);
    const validate = ajv.compile({
      type: 'object',
      properties: {
        level: {
          type: 'string',
          enum: ['Intermediate', 'Constructor', '__PROTO__'],
          transform: ['trim', 'toEnumCase'],
        },
        author: { type: 'string', transform: ['trimStart', 'trimEnd', 'capitalize'] },
        title: { type: 'string', transform: ['toLowerCase', 'startCase'] },
        code: { type: 'string', const: 'EN', transform: ['trimLeft', 'trimRight', 'toUpperCase'] },
        count: { type: 'integer', transform: ['trim'] },
      },
    });
    const data = {
      level: ' intermediate ',
      author: '  ALICE   ',
      title: 'RUNTIME THEME',
      code: ' en ',
      count: 2,
    };
    expect(validate(data)).toBe(true);
    expect(data).toEqual({
      level: 'Intermediate',
      author: 'Alice',
      title: 'Runtime Theme',
      code: 'EN',
      count: 2,
    });
    data.level = 'constructor';
    expect(validate(data)).toBe(true);
    expect(data.level).toBe('Constructor');
    data.level = '__proto__';
    expect(validate(data)).toBe(true);
    expect(data.level).toBe('__PROTO__');
    data.code = ' fr ';
    expect(validate(data)).toBe(false);
    expect(data.code).toBe('FR');
    expect(validate.errors?.map(({ instancePath, keyword }) => [instancePath, keyword])).toEqual([
      ['/code', 'const'],
    ]);

    const reject = ajv.compile({
      type: 'array',
      items: { type: 'string', enum: ['Beginner'], transform: ['toEnumCase'] },
    });
    const invalid = ['constructor', '__proto__'];
    expect(reject(invalid)).toBe(false);
    expect(reject.errors?.map(({ keyword }) => keyword)).toEqual(['enum', 'enum']);
    expect(invalid).toEqual(['constructor', '__proto__']);
  },
);

it('rejects invalid transform definitions at schema compilation', () => {
  const ajv = createAjv();
  expect(() => ajv.compile({ type: 'string', transform: ['toEnumCase'] })).toThrow(
    'requires "enum"',
  );
  expect(() =>
    ajv.compile({ type: 'string', enum: ['One', 'one'], transform: ['toEnumCase'] }),
  ).toThrow('requires all lowercased "enum" values to be unique');
  expect(() => ajv.compile({ type: 'string', transform: ['constructor'] })).toThrow(
    'keyword "transform" value is invalid',
  );
});
