function isVisible(element: HTMLElement) {
  return element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible';
}

export function captureMonacoInitialFocus(element: HTMLElement) {
  if (!isVisible(element)) return undefined;
  const root = element.getRootNode() as Document | ShadowRoot;
  const activeElement = () => root.activeElement ?? element.ownerDocument.activeElement;
  const activeOnMount = activeElement();
  return () => isVisible(element) && activeElement() === activeOnMount;
}
