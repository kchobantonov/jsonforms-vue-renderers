import {
  defaultTranslator,
  type ControlElement,
  type JsonSchema,
  type Layout,
} from '@jsonforms/core';
import { expect, it } from 'vitest';
import { permitsEmptyTupleValue, tupleDetails, tupleValueSummary } from '../src/util/tupleDetails';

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
  expect(permitsEmptyTupleValue({ $ref: '#/definitions/address' }, root)).toBe(false);
  expect(permitsEmptyTupleValue({ allOf: [{ minItems: 1 }] }, root)).toBe(false);
  expect(permitsEmptyTupleValue({ type: 'array' }, root)).toBe(true);
});
