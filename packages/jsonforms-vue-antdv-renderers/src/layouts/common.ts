import type { UISchemaElement } from '@jsonforms/core';

export const dispatchProps = (layout: any, element: UISchemaElement, index: number) => ({
  key: layout.value.path + '-' + index,
  schema: layout.value.schema,
  uischema: element,
  path: layout.value.path,
  enabled: layout.value.enabled,
  readonly: layout.value.readonly,
  renderers: layout.value.renderers,
  cells: layout.value.cells,
});
