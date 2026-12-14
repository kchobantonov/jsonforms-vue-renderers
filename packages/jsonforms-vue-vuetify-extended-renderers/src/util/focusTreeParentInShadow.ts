// Vuetify resolves the parent activator from document, which cannot see into a shadow root.
export function focusTreeParentInShadow(event: KeyboardEvent) {
  const item = event.target;
  if (!(item instanceof HTMLElement) || item.role !== 'treeitem') return;
  if (event.key !== (getComputedStyle(item).direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft'))
    return;
  if (item.getAttribute('aria-expanded') === 'true') return;

  const shadow = item.getRootNode();
  if (!(shadow instanceof ShadowRoot)) return;
  const parentId = item.closest('.v-list-group__items')?.getAttribute('aria-labelledby');
  const parent = parentId && shadow.getElementById(parentId);
  if (parent) {
    event.preventDefault();
    event.stopPropagation();
    parent.focus();
  }
}
