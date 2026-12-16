import {
  createLabelDescriptionFrom,
  encode,
  getCombinedErrorMessage,
  getI18nKey,
  Resolve,
  type ControlElement,
  type ErrorTranslator,
  type JsonSchema,
  type Translator,
  type UISchemaElement,
} from '@jsonforms/core';
import type { ErrorObject } from 'ajv';
import { positionalArrayDefinition, resolveTupleValue } from '../tuple/tupleSchema';
import { sectionBindings } from './containerValidation';
import { displayableErrors, errorTarget, hasPathPrefix, schemaSummaryErrors } from './errorPaths';

export function collectionSummaryErrors(
  core: Parameters<typeof displayableErrors>[0],
  scope: string[],
) {
  const { schema, additional } = displayableErrors(core);
  return [...schemaSummaryErrors(schema), ...additional].filter((error) => {
    const target = errorTarget(error);
    return target.length > scope.length && hasPathPrefix(target, scope);
  });
}

function childItem(schema: JsonSchema | undefined, position: number) {
  if (!schema) return undefined;
  const tuple = positionalArrayDefinition(schema);
  return tuple ? (tuple.prefix[position] ?? tuple.tail) : (schema.items as JsonSchema | undefined);
}

interface SummaryContext {
  scope: string[];
  rootSchema: JsonSchema;
  translate: Translator;
  translateError: ErrorTranslator;
  detailForItem?: (
    control: ControlElement,
    schema: JsonSchema,
    itemPath: string[],
  ) => UISchemaElement | undefined;
}

interface CollectionSummaryContext extends SummaryContext {
  itemSchema: JsonSchema | undefined;
  itemLayout: (rowPath: string[]) => UISchemaElement | undefined;
}

const rowIndex = /^(0|[1-9]\d*)$/;

function readField(schema: JsonSchema | undefined, key: string, root: JsonSchema) {
  const resolved = schema && resolveTupleValue(schema, root);
  const parent = typeof resolved === 'object' ? resolved : undefined;
  if (parent?.type === 'array' && rowIndex.test(key)) {
    const child = childItem(parent, Number(key));
    return {
      schema: typeof child === 'object' ? child : undefined,
      position: Number(key) + 1,
    };
  }
  return { schema: parent && Resolve.schema(parent, `#/properties/${encode(key)}`, root) };
}

function fieldLabel(
  key: string,
  path: string,
  schema: JsonSchema | undefined,
  control: ControlElement | undefined,
  translate: Translator,
) {
  const labelDescription = control && createLabelDescriptionFrom(control, schema);
  const fallback = labelDescription?.text || schema?.title || key || '""';
  const label = getI18nKey(schema, control, path, 'label');
  return translate(label, fallback, { schema, uischema: control, path }) || fallback;
}

export function formatCollectionSummary(errors: ErrorObject[], context: CollectionSummaryContext) {
  const { itemSchema, itemLayout } = context;
  const controlsFor = createControlLookup();
  return errors.map((error) => {
    const path = errorTarget(error);
    const scope = path.slice(0, context.scope.length + 1);
    const row = path[context.scope.length] ?? '';
    return formatEntry(
      error,
      path,
      {
        ...context,
        scope,
        schema: itemSchema,
        element: itemLayout(scope),
        fallbackPath: row,
        itemIndex: rowIndex.test(row) ? Number(row) : undefined,
      },
      controlsFor,
    );
  });
}

interface SectionSummaryContext extends SummaryContext {
  schema: JsonSchema | undefined;
  element: UISchemaElement | undefined;
  itemIndex?: number;
  nodeAt?: (
    path: string,
    segments: string[],
  ) => { schema: JsonSchema; element: UISchemaElement } | undefined;
  fallbackPath?: string;
}

function createControlLookup() {
  const empty = new Map<string, ControlElement>();
  const controls = new WeakMap<UISchemaElement, typeof empty>();
  return (element?: UISchemaElement) => {
    if (!element) return empty;
    const cached = controls.get(element);
    if (cached) return cached;
    const bindings = new Map(
      sectionBindings(element).map(({ path, control }) => [JSON.stringify(path), control]),
    );
    controls.set(element, bindings);
    return bindings;
  };
}

function sectionFields(
  path: string[],
  context: SectionSummaryContext,
  controlsFor: ReturnType<typeof createControlLookup>,
) {
  const { scope, schema, element, rootSchema, translate, nodeAt, detailForItem } = context;
  const relative = path.slice(scope.length);
  let current: JsonSchema | undefined = schema;
  let base = 0;
  let bindings = controlsFor(element);
  let control = bindings.get('[]');
  const labels = relative.map((key, index) => {
    const segments = path.slice(0, scope.length + index);
    const parent = nodeAt?.(segments.join('.'), segments);
    if (parent) {
      current = parent.schema;
      base = index;
      bindings = controlsFor(parent.element);
    }
    const field = readField(current, key, rootSchema);
    current = field.schema;
    const prefix = path.slice(0, scope.length + index + 1);
    if (field.position !== undefined) {
      const layout = control && current && detailForItem?.(control, current, prefix);
      if (layout) {
        base = index + 1;
        bindings = controlsFor(layout);
      }
    }
    control = bindings.get(JSON.stringify(relative.slice(base, index + 1)));
    return field.position === undefined
      ? fieldLabel(key, prefix.join('.'), current, control, translate)
      : String(field.position);
  });
  return { labels, schema: current, control };
}

function formatEntry(
  error: ErrorObject,
  path: string[],
  context: SectionSummaryContext,
  controlsFor: ReturnType<typeof createControlLookup>,
) {
  const { translate, translateError, itemIndex, fallbackPath } = context;
  const { labels, schema, control } = sectionFields(path, context, controlsFor);
  const prefix = itemIndex === undefined ? [] : [String(itemIndex + 1)];
  return {
    path: [...prefix, ...labels].join(' / ') || fallbackPath || '',
    message: getCombinedErrorMessage(
      [error],
      translateError,
      translate,
      schema,
      control,
      path.join('.'),
    ),
  };
}

export function formatSectionSummary(errors: ErrorObject[], context: SectionSummaryContext) {
  const controlsFor = createControlLookup();
  return errors.map((error) => formatEntry(error, errorTarget(error), context, controlsFor));
}
