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

export function activateCollapseHeader(event: KeyboardEvent) {
  // Ant Design handles Enter. Add Space on the header while leaving
  // the controls inside the panel to handle their own keyboard events.
  const header = event.target;
  if (!(header instanceof HTMLElement) || !header.matches('[role="button"][aria-expanded]')) return;
  if (header.parentElement !== event.currentTarget) return;
  event.preventDefault();
  header.click();
}
