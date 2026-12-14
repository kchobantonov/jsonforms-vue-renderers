import {
  Resolve,
  createControlElement,
  findUISchema,
  type ControlElement,
  type JsonSchema,
  type StatePropsOfArrayControl,
  type Tester,
} from '@jsonforms/core';
import {
  isUnrestrictedSchema,
  getSchemaTypesAsArray,
} from '@chobantonov/jsonforms-vue-renderer-common';

const unrestrictedItemSchema = { type: getSchemaTypesAsArray({}) };

export function arrayItemEditorSchema(schema: JsonSchema): JsonSchema {
  if (!isUnrestrictedSchema(schema)) return schema;
  // Core's root-pointer resolver treats an empty or boolean item schema as absent.
  return typeof schema === 'object'
    ? { ...schema, ...unrestrictedItemSchema }
    : unrestrictedItemSchema;
}

export const isUnrestrictedArray: Tester = (ui, parent, context) => {
  if (ui.type !== 'Control' && ui.type !== 'ListWithDetail') return false;
  const schema = Resolve.schema(parent, (ui as ControlElement).scope, context.rootSchema);
  return (
    schema?.type === 'array' &&
    isUnrestrictedSchema(Resolve.schema(schema, 'items', context.rootSchema))
  );
};

/** Keep normal detail selection, including explicit layouts and registered entries. */
export function findArrayItemDetail(
  control: Pick<
    StatePropsOfArrayControl,
    'uischemas' | 'schema' | 'uischema' | 'path' | 'rootSchema'
  >,
) {
  const { uischemas, schema, uischema, path, rootSchema } = control;
  const fallback = isUnrestrictedSchema(schema) ? () => createControlElement('#') : undefined;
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
