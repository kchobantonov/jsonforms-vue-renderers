import { Resolve, type ControlElement, type JsonSchema } from '@jsonforms/core';
import { expect, it } from 'vitest';
import {
  arrayItemEditorSchema,
  findArrayItemDetail,
  isMixedItemArray,
  isUnrestrictedArray,
} from '../src/util/arrayItemDetail';

const rootControl: ControlElement = { type: 'Control', scope: '#' };
const rootSchema = { type: 'array', items: true } as unknown as JsonSchema;
const context = { rootSchema, config: {} };

it('matches unrestricted items through the array binding and keeps typed or forbidden items distinct', () => {
  expect(isUnrestrictedArray(rootControl, rootSchema, context)).toBe(true);
  const parent = {
    type: 'object',
    properties: { rows: { type: 'array', items: {} } },
  } as JsonSchema;
  expect(
    isUnrestrictedArray({ ...rootControl, scope: '#/properties/rows' }, parent, {
      ...context,
      rootSchema: parent,
    }),
  ).toBe(true);
  for (const items of [false, { type: 'number' }, { properties: { a: { type: 'string' } } }]) {
    const schema = { type: 'array', items } as JsonSchema;
    expect(isUnrestrictedArray(rootControl, schema, { ...context, rootSchema: schema })).toBe(
      false,
    );
  }
});

it('selects whole-value detail for constrained mixed items while retaining their schema', () => {
  const itemSchema: JsonSchema = { type: ['boolean', 'null'] };
  const schema: JsonSchema = { type: 'array', items: { $ref: '#/definitions/value' } };
  schema.definitions = { value: itemSchema };
  const context = { rootSchema: schema };
  expect(isMixedItemArray(rootControl, schema, context)).toBe(true);
  expect(isUnrestrictedArray(rootControl, schema, context)).toBe(false);
  expect(arrayItemEditorSchema(itemSchema)).toBe(itemSchema);
  expect(
    findArrayItemDetail({
      schema: itemSchema,
      uischema: rootControl,
      path: '',
      rootSchema: schema,
    }),
  ).toEqual(rootControl);
});

it('uses a whole-value Control only as the generated detail for unrestricted items', () => {
  const item = {
    schema: true as unknown as JsonSchema,
    uischema: rootControl,
    path: '',
    rootSchema,
  };
  const registered = { type: 'Label', text: 'Registered detail' };
  const authored = { type: 'VerticalLayout', elements: [] };
  const uischemas = [
    {
      tester: (schema: JsonSchema) => ((schema as unknown) === true ? 3 : -1),
      uischema: registered,
    },
  ];
  expect(findArrayItemDetail(item)).toEqual(rootControl);
  expect(findArrayItemDetail({ ...item, uischemas })).toBe(registered);
  expect(
    findArrayItemDetail({
      ...item,
      uischemas,
      uischema: { ...rootControl, options: { detail: authored } },
    }),
  ).toBe(authored);
  expect(
    findArrayItemDetail({
      ...item,
      uischemas,
      uischema: { ...rootControl, options: { detail: 'GENERATE' } },
    }),
  ).toEqual(rootControl);
  expect(
    findArrayItemDetail({
      ...item,
      schema: { type: 'object', properties: { title: { type: 'string' } } },
    }),
  ).toMatchObject({
    type: 'VerticalLayout',
    elements: [{ type: 'Control', scope: '#/properties/title' }],
  });
});

it('keeps every JSON value type available at the item editor root', () => {
  const editor = arrayItemEditorSchema(rootSchema.items as JsonSchema);
  expect(Resolve.schema(editor, '#', rootSchema)).toBe(editor);
  expect(editor.type).toEqual(
    expect.arrayContaining(['array', 'object', 'string', 'number', 'boolean', 'null']),
  );

  const annotated = { title: 'Unrestricted item' };
  expect(arrayItemEditorSchema(annotated)).toMatchObject({ ...annotated, type: editor.type });
  const typed = { type: 'string' } as JsonSchema;
  expect(arrayItemEditorSchema(typed)).toBe(typed);
});
