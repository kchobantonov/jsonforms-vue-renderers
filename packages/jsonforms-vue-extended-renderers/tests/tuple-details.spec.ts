import {
  defaultTranslator,
  type ControlElement,
  type JsonSchema,
  type Layout,
} from '@jsonforms/core';
import { expect, it } from 'vitest';
import { canEmptyCompositeValue } from '@chobantonov/jsonforms-vue-renderer-common';
import { tupleDetails, tupleValueSummary } from '../src/util/tupleDetails';
import { createAjv } from '../src/core/validate';

const schema: JsonSchema = { type: 'object', properties: { city: { type: 'string' } } };
const control: ControlElement = { type: 'Control', scope: '#' };
const layout: Layout = {
  type: 'Group',
  elements: [{ type: 'Control', scope: '#/properties/city' }],
};
const path = 'positions.0';

it('uses position registry layouts and guards self-delegation', () => {
  const entries = [
    { tester: () => 1, uischema: layout },
    {
      tester: () => 2,
      uischema: {
        ...control,
        options: { summary: { type: 'Control', scope: '#/properties/city' } },
      },
    },
  ];
  const recovered = tupleDetails(schema, schema, path, control, entries);
  expect(recovered.cycle).toBe(true);
  expect(recovered.layout).toMatchObject({ type: 'VerticalLayout', elements: layout.elements });
  expect(recovered.presentation.options.summary.scope).toBe('#/properties/city');
  expect(tupleDetails(schema, schema, path, control, entries.slice(0, 1)).layout).toBe(layout);
  expect(
    tupleDetails(schema, schema, path, { ...control, options: { detail: layout } }, entries).layout,
  ).toBe(layout);
});

it('summarizes object values and arrays without coercing or creating a missing value', () => {
  const summary = { scope: '#/properties/city' };
  expect(tupleValueSummary({ city: 'Portland' }, summary, defaultTranslator)).toBe('Portland');
  expect(tupleValueSummary({}, summary, defaultTranslator)).toBe('View details');
  expect(tupleValueSummary(undefined, summary, defaultTranslator)).toBe('Not set');
  expect(tupleValueSummary([1, 2, 3], { scope: '#' }, defaultTranslator)).toBe('1, 2 (+1 more)');
  expect(tupleValueSummary([{ city: 'Paris' }, { city: 'Rome' }], summary, defaultTranslator)).toBe(
    'Paris, Rome',
  );
});

it('honors applicable empty-value bounds through local schema references', () => {
  const root: JsonSchema = { definitions: { address: { required: ['city'] } } };
  const address = { city: 'Paris' };
  const constraint = { $ref: '#/definitions/address' };
  expect(canEmptyCompositeValue(address, constraint, root, undefined, true)).toBe(false);
  expect(canEmptyCompositeValue(address, constraint, root, undefined, false)).toBe(true);
  expect(canEmptyCompositeValue([1], { allOf: [{ minItems: 1 }] }, root, undefined, true)).toBe(
    false,
  );
  expect(canEmptyCompositeValue(address, { minItems: 1 }, root, undefined, true)).toBe(true);
  expect(canEmptyCompositeValue([1], { required: ['city'] }, root, undefined, true)).toBe(true);
  expect(canEmptyCompositeValue([], { type: 'array' }, root, undefined, false)).toBe(false);
});

it('takes a zero matching minimum only from a supporting dialect', () => {
  const value = ['555'];
  const root = { definitions: { phoneMinimum: { contains: { type: 'string' }, minContains: 0 } } };
  const constraint = { $ref: '#/definitions/phoneMinimum' };
  const modern = createAjv(undefined, undefined, 'draft-2020-12');
  expect(canEmptyCompositeValue(value, constraint, root, createAjv(), true)).toBe(false);
  expect(canEmptyCompositeValue(value, constraint, root, modern, true)).toBe(true);
});

it('checks required children on an authored reference to an object editor', () => {
  const object: JsonSchema = { type: 'object', properties: { city: { type: 'string' } } };
  const root = { definitions: { object } };
  const reference = { $ref: '#/definitions/object', required: ['city'] };
  const value = { city: 'Paris' };
  expect(canEmptyCompositeValue(value, object, root, undefined, true, reference)).toBe(false);
  expect(canEmptyCompositeValue(value, object, root, undefined, false, reference)).toBe(true);
});
