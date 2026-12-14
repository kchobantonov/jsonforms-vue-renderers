import { toDataPathSegments, type Layout, type UISchemaElement } from '@jsonforms/core';
import type { ErrorObject } from 'ajv';
import { displayableErrors, errorTarget, hasPathPrefix, schemaSummaryErrors } from './errorPaths';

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
type ContainerKind = 'section' | 'collection' | 'item';
type ErrorIndex = {
  present: Set<string>;
  descendants: Set<string>;
  targets: string[][];
};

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

function indexErrorTargets(targets: string[][]): ErrorIndex {
  const present = new Set<string>();
  const descendants = new Set<string>();
  for (const target of targets) {
    present.add(pathKey(target));
    for (let length = 0; length < target.length; length++) {
      const ancestor = pathKey(target.slice(0, length));
      descendants.add(ancestor);
      present.add(ancestor);
    }
  }
  return { present, descendants, targets };
}

function validationIndex(core: ValidationCore | undefined): ErrorIndex {
  const { schema, additional } = displayableErrors(core);
  let secondary = indexes.get(schema);
  if (!secondary) indexes.set(schema, (secondary = new WeakMap()));
  const cached = secondary.get(additional);
  if (cached) return cached;
  const index = indexErrorTargets([...schemaSummaryErrors(schema), ...additional].map(errorTarget));
  secondary.set(additional, index);
  return index;
}

function indicatorPolicy(element: UISchemaElement, kind: ContainerKind, config: Config) {
  const local = element.options ?? {};
  const global = config.jsonformsExtended ?? {};
  const enabled =
    local.showValidationIndicator ?? global.showValidationIndicator ?? kind !== 'section';
  const hideCollection =
    kind === 'collection' &&
    (local.hideArraySummaryValidation ?? config.hideArraySummaryValidation);
  return {
    visible: enabled && !hideCollection,
    showCount: (local.showValidationIndicatorCount ?? global.showValidationIndicatorCount) === true,
  };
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
  path: string,
  config?: Config,
  kind: ContainerKind = 'section',
): Indicator | undefined {
  const { visible, showCount } = indicatorPolicy(element, kind, config ?? {});
  if (!visible) return;
  const collection = kind === 'collection';
  const context = path ? path.split('.') : [];
  const scopes =
    kind === 'section' ? bindingPaths(element).map((bound) => [...context, ...bound]) : [context];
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
