import {
  Resolve,
  createControlElement,
  findUISchema,
  type ControlElement,
  type JsonFormsUISchemaRegistryEntry,
  type JsonSchema,
  type StatePropsOfArrayControl,
  type Tester,
  type TesterContext,
  type UISchemaElement,
} from '@jsonforms/core';
import {
  isMixedValueSchema,
  isUnrestrictedSchema,
  getSchemaTypesAsArray,
  findTableRowDetail,
} from '@chobantonov/jsonforms-vue-renderer-common';

const unrestrictedItemSchema = { type: getSchemaTypesAsArray({}) };

export function arrayItemEditorSchema(schema: JsonSchema): JsonSchema {
  if (!isUnrestrictedSchema(schema)) return schema;
  // Core's root-pointer resolver treats an empty or boolean item schema as absent.
  return typeof schema === 'object'
    ? { ...schema, ...unrestrictedItemSchema }
    : unrestrictedItemSchema;
}

function boundArrayItemSchema(ui: UISchemaElement, parent: JsonSchema, context: TesterContext) {
  if (ui.type !== 'Control' && ui.type !== 'ListWithDetail') return undefined;
  const schema = Resolve.schema(parent, (ui as ControlElement).scope, context.rootSchema);
  return schema?.type === 'array' ? Resolve.schema(schema, 'items', context.rootSchema) : undefined;
}

export const isUnrestrictedArray: Tester = (ui, parent, context) =>
  isUnrestrictedSchema(boundArrayItemSchema(ui, parent, context));

export const isMixedItemArray: Tester = (ui, parent, context) =>
  isMixedValueSchema(boundArrayItemSchema(ui, parent, context));

/** Keep normal detail selection, including explicit layouts and registered entries. */
export function findArrayItemDetail(
  control: Pick<
    StatePropsOfArrayControl,
    'uischemas' | 'schema' | 'uischema' | 'path' | 'rootSchema'
  >,
) {
  const { uischemas, schema, uischema, path, rootSchema } = control;
  const fallback = isMixedValueSchema(schema) ? () => createControlElement('#') : undefined;
  return findUISchema(
    uischemas ?? [],
    schema,
    uischema.scope,
    path,
    fallback,
    uischema,
    rootSchema,
  );
}

export function findSummaryItemDetail(
  uischema: ControlElement,
  schema: JsonSchema,
  rootSchema: JsonSchema,
  uischemas: JsonFormsUISchemaRegistryEntry[],
  rowPath: string[],
) {
  const presentation = uischema.options?.rowDetail?.presentation;
  if (presentation === 'dialog' || presentation === 'panel') {
    return findTableRowDetail({ uischema, schema, rootSchema }, rowPath.join('.'), uischemas);
  }
  return findArrayItemDetail({
    uischema,
    schema,
    rootSchema,
    uischemas,
    path: rowPath.slice(0, -1).join('.'),
  });
}
