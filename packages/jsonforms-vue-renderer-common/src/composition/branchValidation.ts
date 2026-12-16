import type { JsonSchema } from '@jsonforms/core';
import type { Ajv, ErrorObject, ValidateFunction } from 'ajv';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import isPlainObject from 'lodash/isPlainObject';
import { toRaw } from 'vue';
import { isolateValueSchema } from '../objects/isolatedSchema';

const validators = new WeakMap<
  Ajv,
  WeakMap<JsonSchema, WeakMap<JsonSchema, ValidateFunction | null>>
>();

export function branchValidator(ajv: Ajv, branch: JsonSchema, root: JsonSchema) {
  const schema = toRaw(branch);
  const context = toRaw(root);
  if (typeof schema !== 'object' || !schema) return;
  let roots = validators.get(ajv);
  if (!roots) validators.set(ajv, (roots = new WeakMap()));
  let schemas = roots.get(context);
  if (!schemas) roots.set(context, (schemas = new WeakMap()));
  if (!schemas.has(schema)) {
    try {
      schemas.set(schema, ajv.compile(isolateValueSchema(schema, context)));
    } catch {
      // Some references require registries or a schema dialect unavailable here.
      schemas.set(schema, null);
    }
  }
  return schemas.get(schema);
}

const structuralErrors = new Set(['required', 'additionalProperties', 'type', 'enum', 'const']);

export function fittingBranchIndex(
  ajv: Ajv | undefined,
  schema: JsonSchema,
  root: JsonSchema,
  data: unknown,
) {
  if (!ajv) return -1;
  // Shared fields alone do not identify a branch that only fits after applying defaults.
  const onlySharedFields =
    isPlainObject(data) &&
    Object.keys(data as object).every((key) =>
      Object.prototype.hasOwnProperty.call(schema.properties ?? {}, key),
    );
  return (
    schema.oneOf?.findIndex((candidate) => {
      const validate = branchValidator(ajv, candidate, root);
      if (!validate) return false;
      const probe = cloneDeep(data);
      const valid = validate(probe);
      if (onlySharedFields && !isEqual(probe, data)) return false;
      return valid || !validate.errors?.some(({ keyword }) => structuralErrors.has(keyword));
    }) ?? -1
  );
}

export function branchErrors(validate: ValidateFunction, data: unknown, path: string) {
  // Host validators can apply defaults, coerce values, or remove properties.
  validate(cloneDeep(data));
  const prefix = path
    ? '/' +
      path
        .split('.')
        .map((part) => part.replace(/~/g, '~0').replace(/\//g, '~1'))
        .join('/')
    : '';
  return (validate.errors ?? []).map((error) => ({
    ...error,
    instancePath: prefix + error.instancePath,
  }));
}

export function mergeBranchErrors(document: ErrorObject[], branch: ErrorObject[]) {
  return [
    ...document,
    ...branch.filter(
      (error) =>
        !document.some(
          (existing) =>
            existing.instancePath === error.instancePath &&
            existing.keyword === error.keyword &&
            existing.message === error.message &&
            isEqual(existing.params, error.params),
        ),
    ),
  ];
}
