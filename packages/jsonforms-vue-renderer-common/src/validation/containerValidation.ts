import { toDataPathSegments, type Layout, type UISchemaElement } from '@jsonforms/core';
import type { ErrorObject } from 'ajv';

type ValidationCore = {
  errors?: ErrorObject[];
  additionalErrors?: ErrorObject[];
  validationMode?: string;
};
type Config = {
  hideArraySummaryValidation?: boolean;
  jsonformsExtended?: {
    showValidationIndicator?: boolean;
    showValidationIndicatorCount?: boolean;
  };
};
type Indicator = { count?: number };
type ErrorIndex = {
  present: Set<string>;
  descendants: Set<string>;
  targets: string[][];
};

const empty: ErrorObject[] = [];
const indexes = new WeakMap<ErrorObject[], WeakMap<ErrorObject[], ErrorIndex>>();
const boundPaths = new WeakMap<UISchemaElement, string[][]>();
const pathKey = (path: string[]) => JSON.stringify(path);

function bindingPaths(element: UISchemaElement) {
  const cached = boundPaths.get(element);
  if (cached) return cached;
  const paths: string[][] = [];
  const seen = new Set<UISchemaElement>();
  function walk(node: UISchemaElement) {
    if (seen.has(node)) return;
    seen.add(node);
    const { scope } = node as UISchemaElement & { scope?: string };
    if (typeof scope === 'string' && (node.type === 'Control' || node.type === 'ListWithDetail')) {
      paths.push(toDataPathSegments(scope));
    }
    (node as Partial<Layout>).elements?.forEach(walk);
  }
  walk(element);
  boundPaths.set(element, paths);
  return paths;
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
      return error.params.additionalProperty ?? error.params.unevaluatedProperty;
    case 'propertyNames':
      return error.params.propertyName;
  }
}

function errorTarget(error: ErrorObject) {
  const pointer = error.instancePath.split('/').slice(1);
  const segments = pointer.map((part) => part.replace(/~1/g, '/').replace(/~0/g, '~'));
  const property = childProperty(error);
  if (typeof property === 'string') segments.push(property);
  return segments;
}

function schemaSummaryErrors(errors: ErrorObject[]) {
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

function validationIndex(core: ValidationCore | undefined): ErrorIndex {
  const mode = core?.validationMode;
  const errors =
    mode === 'ValidateAndHide' || mode === 'NoValidation' ? empty : (core?.errors ?? empty);
  const additional = core?.additionalErrors ?? empty;
  let secondary = indexes.get(errors);
  if (!secondary) indexes.set(errors, (secondary = new WeakMap()));
  const cached = secondary.get(additional);
  if (cached) return cached;
  const present = new Set<string>();
  const descendants = new Set<string>();
  const targets = [...schemaSummaryErrors(errors), ...additional].map(errorTarget);
  for (const target of targets) {
    present.add(pathKey(target));
    for (let length = 0; length < target.length; length++) {
      const ancestor = pathKey(target.slice(0, length));
      descendants.add(ancestor);
      present.add(ancestor);
    }
  }
  const index = { present, descendants, targets };
  secondary.set(additional, index);
  return index;
}

export function containerValidation(
  core: ValidationCore | undefined,
  element: UISchemaElement,
  path: string,
  config?: Config,
  kind: 'section' | 'collection' | 'item' = 'section',
): Indicator | undefined {
  const collection = kind === 'collection';
  const options = element.options;
  const global = config?.jsonformsExtended;
  if (
    !(options?.showValidationIndicator ?? global?.showValidationIndicator ?? kind !== 'section')
  ) {
    return;
  }
  if (collection && (options?.hideArraySummaryValidation ?? config?.hideArraySummaryValidation)) {
    return;
  }
  const context = path ? path.split('.') : [];
  const scopes =
    kind === 'section' ? bindingPaths(element).map((bound) => [...context, ...bound]) : [context];
  const { present, descendants, targets } = validationIndex(core);
  const presence = collection ? descendants : present;
  if (!scopes.some((scope) => presence.has(pathKey(scope)))) return;
  if ((options?.showValidationIndicatorCount ?? global?.showValidationIndicatorCount) !== true) {
    return {};
  }
  return {
    count: targets.filter((target) =>
      scopes.some(
        (scope) =>
          (!collection || target.length > scope.length) &&
          scope.every((part, index) => target[index] === part),
      ),
    ).length,
  };
}

export function firstInvalidArrayIndex(
  core: ValidationCore | undefined,
  path: string,
  length: number,
) {
  const parent = path ? path.split('.') : [];
  let first: number | undefined;
  for (const target of validationIndex(core).targets) {
    if (!parent.every((value, index) => value === target[index])) continue;
    const item = target[parent.length];
    if (item === undefined || !/^(0|[1-9]\d*)$/.test(item)) continue;
    const index = Number(item);
    if (index < length && (first === undefined || index < first)) first = index;
  }
  return first;
}
