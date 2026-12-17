import {
  toDataPathSegments,
  type ControlElement,
  type Layout,
  type UISchemaElement,
} from '@jsonforms/core';
import type { ErrorObject } from 'ajv';
import {
  displayableErrors,
  errorTarget,
  hasPathPrefix,
  objectPointer,
  rejectedPropertyName,
  schemaSummaryErrors,
} from './errorPaths';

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
    hideArraySummaryValidation?: boolean;
  };
};
type Indicator = { count?: number };
type ContainerKind = 'section' | 'collection' | 'item';
type ErrorIndex = {
  present: Set<string>;
  descendants: Set<string>;
  targets: string[][];
  direct: Map<string, ErrorObject[]>;
  rejectedProperties: Map<string, ErrorObject[]>;
  invalidNames: Map<string, ErrorObject[]>;
};

const indexes = new WeakMap<ErrorObject[], WeakMap<ErrorObject[], ErrorIndex>>();
const sectionControls = new WeakMap<
  UISchemaElement,
  { path: string[]; control: ControlElement }[]
>();
const pathKey = (path: string[]) => JSON.stringify(path);

export function sectionBindingPath(element: UISchemaElement): string[] | undefined {
  if (element.type !== 'Control' && element.type !== 'ListWithDetail') return;
  const { scope } = element as UISchemaElement & { scope?: unknown };
  if (typeof scope === 'string') return toDataPathSegments(scope);
}

export function sectionBindings(element: UISchemaElement) {
  const cached = sectionControls.get(element);
  if (cached) return cached;
  const bindings: { path: string[]; control: ControlElement }[] = [];
  const seen = new Set<UISchemaElement>();
  function walk(node: UISchemaElement) {
    if (seen.has(node)) return;
    seen.add(node);
    const path = sectionBindingPath(node);
    if (path) bindings.push({ path, control: node as ControlElement });
    (node as Partial<Layout>).elements?.forEach(walk);
  }
  walk(element);
  sectionControls.set(element, bindings);
  return bindings;
}

function sectionScopes(element: UISchemaElement, context: string[]) {
  return sectionBindings(element).map(({ path }) => [...context, ...path]);
}

export function sectionSummaryErrors(
  core: ValidationCore | undefined,
  element: UISchemaElement,
  context: string[],
  kind: 'section' | 'item' = 'section',
) {
  const scopes = kind === 'item' ? [context] : sectionScopes(element, context);
  const { schema, additional } = displayableErrors(core);
  return [...schemaSummaryErrors(schema), ...additional].filter((error) => {
    const target = errorTarget(error);
    return scopes.some((scope) => hasPathPrefix(target, scope));
  });
}

function indexError(index: Map<string, ErrorObject[]>, key: string, error: ErrorObject) {
  const matches = index.get(key);
  if (matches) matches.push(error);
  else index.set(key, [error]);
}

function indexErrorTargets(errors: ErrorObject[]): ErrorIndex {
  const present = new Set<string>();
  const descendants = new Set<string>();
  const direct = new Map<string, ErrorObject[]>();
  const rejectedProperties = new Map<string, ErrorObject[]>();
  const invalidNames = new Map<string, ErrorObject[]>();
  const targets = errors.map((error) => {
    const target = errorTarget(error);
    const key = pathKey(target);
    if (rejectedPropertyName(error) !== undefined) {
      indexError(rejectedProperties, error.instancePath, error);
    }
    if (propertyNameForError(error) !== undefined) {
      indexError(invalidNames, error.instancePath, error);
    } else {
      indexError(direct, key, error);
    }
    present.add(key);
    for (let length = 0; length < target.length; length++) {
      const ancestor = pathKey(target.slice(0, length));
      descendants.add(ancestor);
      present.add(ancestor);
    }
    return target;
  });
  return { present, descendants, targets, direct, rejectedProperties, invalidNames };
}

function validationIndex(core: ValidationCore | undefined): ErrorIndex {
  const { schema, additional } = displayableErrors(core);
  let secondary = indexes.get(schema);
  if (!secondary) indexes.set(schema, (secondary = new WeakMap()));
  const cached = secondary.get(additional);
  if (cached) return cached;
  const index = indexErrorTargets([...schemaSummaryErrors(schema), ...additional]);
  secondary.set(additional, index);
  return index;
}

export function directValidationErrors(core: ValidationCore | undefined, path: string) {
  return validationIndex(core).direct.get(pathKey(path ? path.split('.') : [])) ?? [];
}

export function hasValidationAtOrBelow(core: ValidationCore | undefined, path: string[]) {
  return validationIndex(core).present.has(pathKey(path));
}

export function trailingItemValidation(
  core: ValidationCore | undefined,
  element: UISchemaElement,
  path: string,
  keys: string[],
  config?: Config,
) {
  const { visible, showCount } = indicatorPolicy(element, 'collection', config ?? {});
  if (!visible) return;
  const scope = path ? path.split('.') : [];
  const { present, targets } = validationIndex(core);
  const first = keys.find((key) => present.has(pathKey([...scope, key])));
  if (first === undefined) return;
  return { count: showCount ? countTrailingErrors(targets, scope, keys) : undefined, first };
}

function countTrailingErrors(targets: string[][], scope: string[], keys: string[]) {
  const candidates = new Set(keys);
  return targets.filter(
    (target) => candidates.has(target[scope.length]) && hasPathPrefix(target, scope),
  ).length;
}

export function rejectedPropertyErrors(
  core: ValidationCore | undefined,
  path: string | readonly string[],
) {
  const pointer = objectPointer(path);
  return validationIndex(core).rejectedProperties.get(pointer) ?? [];
}

function propertyNameForError(error: ErrorObject): string | undefined {
  const name =
    error.propertyName ?? (error.keyword === 'propertyNames' && error.params.propertyName);
  if (typeof name === 'string') return name;
}

export function propertyNameErrors(
  core: ValidationCore | undefined,
  path: string | readonly string[],
) {
  const errors = validationIndex(core).invalidNames.get(objectPointer(path)) ?? [];
  const specific = new Set(
    errors.filter(({ keyword }) => keyword !== 'propertyNames').map(propertyNameForError),
  );
  const byName = new Map<string, ErrorObject[]>();
  for (const error of errors) {
    const name = propertyNameForError(error);
    if (name !== undefined && (error.keyword !== 'propertyNames' || !specific.has(name))) {
      indexError(byName, name, error);
    }
  }
  return byName;
}

function indicatorPolicy(element: UISchemaElement, kind: ContainerKind, config: Config) {
  const local = element.options ?? {};
  const global = config.jsonformsExtended ?? {};
  const enabled =
    local.showValidationIndicator ?? global.showValidationIndicator ?? kind !== 'section';
  const hideCollection = kind === 'collection' && hideCollectionSummary(local, config);
  return {
    visible: enabled && !hideCollection,
    showCount: (local.showValidationIndicatorCount ?? global.showValidationIndicatorCount) === true,
  };
}

function hideCollectionSummary(local: UISchemaElement['options'], config: Config) {
  return (
    local?.hideArraySummaryValidation ??
    config.jsonformsExtended?.hideArraySummaryValidation ??
    config.hideArraySummaryValidation
  );
}

function countScopedErrors(targets: string[][], scopes: string[][], descendantsOnly: boolean) {
  return targets.filter((target) =>
    scopes.some(
      (scope) => (!descendantsOnly || target.length > scope.length) && hasPathPrefix(target, scope),
    ),
  ).length;
}

export function containerValidation(
  core: ValidationCore | undefined,
  element: UISchemaElement,
  path: string | string[],
  config?: Config,
  kind: ContainerKind = 'section',
): Indicator | undefined {
  const { visible, showCount } = indicatorPolicy(element, kind, config ?? {});
  if (!visible) return;
  const collection = kind === 'collection';
  const context = typeof path === 'string' ? (path ? path.split('.') : []) : path;
  const scopes = kind === 'section' ? sectionScopes(element, context) : [context];
  const { present, descendants, targets } = validationIndex(core);
  const presence = collection ? descendants : present;
  if (!scopes.some((scope) => presence.has(pathKey(scope)))) return;
  return showCount ? { count: countScopedErrors(targets, scopes, collection) } : {};
}

export function firstInvalidArrayIndex(
  core: ValidationCore | undefined,
  path: string,
  length: number,
) {
  const parent = path ? path.split('.') : [];
  let first: number | undefined;
  for (const target of validationIndex(core).targets) {
    if (!hasPathPrefix(target, parent)) continue;
    const item = target[parent.length];
    if (item === undefined || !/^(0|[1-9]\d*)$/.test(item)) continue;
    const index = Number(item);
    if (index < length && (first === undefined || index < first)) first = index;
  }
  return first;
}
