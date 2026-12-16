import { type Layout, type UISchemaElement } from '@jsonforms/core';
import vectors from '@chobantonov/jsonforms-extended-spec/conformance/behavior.json';
import type { ErrorObject } from 'ajv';
import { expect, test } from 'vitest';
import {
  containerValidation,
  directValidationErrors,
  rejectedPropertyErrors,
  rejectedPropertyName,
} from '@chobantonov/jsonforms-vue-renderer-common';

const error = (instancePath: string, keyword = 'type', params = {}): ErrorObject => ({
  instancePath,
  schemaPath: '#/properties/fixture',
  keyword,
  params,
});
const bound = (scope: string, type = 'Control'): UISchemaElement & { scope: string } => ({
  type,
  scope,
});
const show = { jsonformsExtended: { showValidationIndicator: true } };
const counts = {
  jsonformsExtended: { showValidationIndicator: true, showValidationIndicatorCount: true },
};
const collection = bound('#');

test('keeps a forbidden property name and a limit-only array error at their reported paths', () => {
  const property = error('/profiles/a.b~1c~0d', 'unevaluatedProperties', {
    unevaluatedProperty: '',
  });
  const limit = error('/rows', 'unevaluatedItems', { limit: 1 });
  const core = { errors: [property, limit] };
  expect(rejectedPropertyName(property)).toBe('');
  expect(rejectedPropertyErrors(core, ['profiles', 'a.b/c~d'])).toEqual([property]);
  expect(rejectedPropertyErrors(core, ['profiles', 'a', 'b/c~d'])).toEqual([]);
  expect(
    rejectedPropertyErrors({ ...core, validationMode: 'ValidateAndHide' }, ['profiles', 'a.b/c~d']),
  ).toEqual([]);
  expect(directValidationErrors(core, 'rows')).toEqual([limit]);
  expect(containerValidation(core, collection, 'rows', counts, 'collection')).toBeUndefined();
});

test('uses segment boundaries from the published array-error-boundary vector', () => {
  const vector = vectors.find(({ id }) => id === 'array-error-boundary')!;
  const input = vector.input as { container: string; errorPath: string };
  const path = '/' + input.errorPath.split('.').join('/');
  const result = containerValidation(
    { errors: [error(path)] },
    collection,
    input.container,
    {},
    'item',
  );
  expect(!!result).toBe((vector.expected as { contributes: boolean }).contributes);
});

test('counts matching entries once even with overlapping hidden and disabled sections', () => {
  const node: Layout = {
    type: 'Group',
    elements: [
      bound('#/properties/contact'),
      {
        type: 'Group',
        options: { showValidationIndicator: false },
        elements: [bound('#/properties/contact/properties/phone')],
      } as Layout,
      bound('#/properties/certifications', 'ListWithDetail'),
    ],
  };
  const core = {
    errors: [error('/employees/1/contact/phone'), error('/employees/10/contact/phone')],
    additionalErrors: [
      error('/employees/1/certifications/2', 'required', { missingProperty: 'name' }),
    ],
  };
  expect(containerValidation(core, node, 'employees.1')).toBeUndefined();
  expect(containerValidation(core, node, 'employees.1', show)).toEqual({});
  expect(containerValidation(core, node, 'employees.1', counts)).toEqual({ count: 2 });
  expect(
    containerValidation(
      core,
      { ...node, options: { showValidationIndicatorCount: false } },
      'employees.1',
      counts,
    ),
  ).toEqual({});
  expect(
    containerValidation(
      core,
      { ...node, options: { showValidationIndicator: false } },
      'employees.1',
      counts,
    ),
  ).toBeUndefined();
  for (const validationMode of ['ValidateAndHide', 'NoValidation']) {
    expect(containerValidation({ ...core, validationMode }, node, 'employees.1', counts)).toEqual({
      count: 1,
    });
  }
});

test('separates collection errors from descendant indicators and normalizes literal pointer keys', () => {
  const own = { errors: [error('/people', 'minItems')] };
  expect(containerValidation(own, collection, 'people', counts, 'collection')).toBeUndefined();
  const core = {
    ...own,
    additionalErrors: [error('/people/1', 'required', { missingProperty: 'a.b/c~d' })],
  };
  expect(containerValidation(core, collection, 'people', counts, 'collection')).toEqual({
    count: 1,
  });
  expect(
    containerValidation(
      core,
      collection,
      'people',
      { hideArraySummaryValidation: true },
      'collection',
    ),
  ).toBeUndefined();
  const node: Layout = { type: 'Category', elements: [bound('#/properties/a.b~1c~0d')] };
  expect(containerValidation(core, node, 'people.1', counts)).toEqual({ count: 1 });
  const root: Layout = { type: 'Category', elements: [bound('#')] };
  expect(containerValidation(core, root, 'people.1', counts)).toEqual({ count: 1 });
});

test('collection suppression leaves item validation available and item options override counts', () => {
  const core = { errors: [error('/people/0/name'), error('/people/0/email')] };
  const suppressed = { ...collection, options: { showValidationIndicator: false } };
  const item: Layout = { type: 'VerticalLayout', elements: [] };
  expect(containerValidation(core, suppressed, 'people', counts, 'collection')).toBeUndefined();
  expect(containerValidation(core, item, 'people.0', counts, 'item')).toEqual({ count: 2 });
  expect(
    containerValidation(
      core,
      { ...item, options: { showValidationIndicatorCount: false } },
      'people.0',
      counts,
      'item',
    ),
  ).toEqual({});
  expect(
    containerValidation(
      core,
      { ...item, options: { showValidationIndicator: false } },
      'people.0',
      counts,
      'item',
    ),
  ).toBeUndefined();
});
