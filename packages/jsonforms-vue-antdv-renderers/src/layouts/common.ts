import type { UISchemaElement } from '@jsonforms/core';
import type { Directive, DirectiveBinding } from 'vue';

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

type CollapsePanelAccessibility = { label: string; contentId: string };

function describeCollapsePanel(
  panel: HTMLElement,
  { value }: DirectiveBinding<CollapsePanelAccessibility>,
) {
  // CollapsePanel forwards attributes to the outer panel. The native header
  // and its content are direct siblings, even when content is rendered lazily.
  const header = panel.querySelector(':scope > [aria-expanded]');
  if (!header) return;
  header.setAttribute('aria-label', value.label);
  const content = header.nextElementSibling;
  if (!content) {
    header.removeAttribute('aria-controls');
    return;
  }
  content.id = value.contentId;
  header.setAttribute('aria-controls', value.contentId);
}

export const collapsePanelAccessibility: Directive<HTMLElement, CollapsePanelAccessibility> = {
  mounted: describeCollapsePanel,
  updated: describeCollapsePanel,
};
