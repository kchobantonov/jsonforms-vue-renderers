import { encode } from '@jsonforms/core';
import type { ErrorObject } from 'ajv';

type ValidationCore = {
  errors?: ErrorObject[];
  additionalErrors?: ErrorObject[];
  validationMode?: string;
};

const empty: ErrorObject[] = [];

export function displayableErrors(core: ValidationCore | undefined) {
  const { validationMode, errors, additionalErrors } = core ?? {};
  const hidden = validationMode === 'ValidateAndHide' || validationMode === 'NoValidation';
  return { schema: hidden ? empty : (errors ?? empty), additional: additionalErrors ?? empty };
}

export function objectPointer(path: string | readonly string[]) {
  const segments = typeof path === 'string' ? (path ? path.split('.') : []) : path;
  return segments.length ? '/' + segments.map(encode).join('/') : '';
}

export const hasPathPrefix = (target: string[], scope: string[]) =>
  scope.every((part, index) => target[index] === part);

export function rejectedPropertyName(error: ErrorObject) {
  let name: unknown;
  if (error.keyword === 'additionalProperties') name = error.params.additionalProperty;
  if (error.keyword === 'unevaluatedProperties') name = error.params.unevaluatedProperty;
  return typeof name === 'string' ? name : undefined;
}

function childProperty(error: ErrorObject): unknown {
  if ('propertyName' in error) return error.propertyName;
  switch (error.keyword) {
    case 'required':
    case 'dependencies':
    case 'dependentRequired':
      return error.params.missingProperty;
    case 'additionalProperties':
    case 'unevaluatedProperties':
      return rejectedPropertyName(error);
    case 'propertyNames':
      return error.params.propertyName;
  }
}

export function errorTarget(error: ErrorObject) {
  const pointer = error.instancePath.split('/').slice(1);
  const segments = pointer.map((part) => part.replace(/~1/g, '/').replace(/~0/g, '~'));
  const property = childProperty(error);
  if (typeof property === 'string') segments.push(property);
  return segments;
}

export function schemaSummaryErrors(errors: ErrorObject[]) {
  const containers = errors.filter(({ keyword }) => keyword === 'contains');
  if (!containers.length) return errors;
  return errors.filter(
    (error) =>
      !containers.some(
        ({ schemaPath, instancePath }) =>
          error.schemaPath.startsWith(schemaPath + '/') &&
          error.instancePath.startsWith(instancePath + '/'),
      ),
  );
}
