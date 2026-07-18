import { onBeforeUnmount, onMounted, type Ref } from 'vue';

const PRIMEVUE_STYLE_SELECTOR = 'style[data-primevue-style-id]';
const WEB_COMPONENT_ROOT_SELECTOR = '.jsonforms-primevue-webcomponent';

/**
 * PrimeVue emits its variable declarations against `:root`. A `:root`
 * selector copied into a shadow tree does not select the component's inner
 * root, so those declarations otherwise continue to come from the host page.
 * Scope them to the web component root while preserving PrimeVue's generated
 * `.dark`, `.app-dark`, attribute, and media-query selectors.
 */
const scopeVariablesToWebComponent = (css: string) =>
  css.replace(/:root/g, WEB_COMPONENT_ROOT_SELECTOR);

const escapeAttributeValue = (value: string) =>
  globalThis.CSS?.escape
    ? globalThis.CSS.escape(value)
    : value.replace(/["\\]/g, '\\$&');

/**
 * PrimeVue 4 (styled mode) injects its theme and component CSS as `<style>`
 * elements into `document.head` at runtime. Those do not cross the shadow DOM
 * boundary, so inside a custom element PrimeVue components render unstyled.
 *
 * This mirrors every PrimeVue style element from `document.head` into the shadow
 * root and keeps them in sync as PrimeVue adds more (it injects lazily, one per
 * component the first time it renders) or updates them (e.g. on theme change).
 *
 * Note: the CSS custom properties (`--p-*`) PrimeVue sets on the document
 * `:root` already inherit through the host into the shadow DOM, so only the rule
 * sets that consume them need to be mirrored.
 */
export function usePrimeVueShadowStyles(
  rootEl: Ref<HTMLElement | undefined>,
): void {
  let observer: MutationObserver | undefined;

  const getShadowRoot = (): ShadowRoot | undefined => {
    const node = rootEl.value?.getRootNode();
    return node instanceof ShadowRoot ? node : undefined;
  };

  const sync = (): void => {
    const shadow = getShadowRoot();
    if (!shadow) {
      return;
    }
    document.head
      .querySelectorAll<HTMLStyleElement>(PRIMEVUE_STYLE_SELECTOR)
      .forEach((source) => {
        const id = source.getAttribute('data-primevue-style-id');
        if (!id) {
          return;
        }
        const selector = `style[data-primevue-style-id="${escapeAttributeValue(id)}"]`;
        const scopedCss = scopeVariablesToWebComponent(
          source.textContent ?? '',
        );
        let target = shadow.querySelector<HTMLStyleElement>(selector);
        if (!target) {
          target = source.cloneNode(true) as HTMLStyleElement;
          target.textContent = scopedCss;
          shadow.appendChild(target);
        } else if (target.textContent !== scopedCss) {
          target.textContent = scopedCss;
        }
      });
  };

  onMounted(() => {
    sync();
    // PrimeVue injects component styles lazily, so watch document.head for any
    // additions/updates and re-mirror.
    observer = new MutationObserver(() => sync());
    observer.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  });

  onBeforeUnmount(() => {
    observer?.disconnect();
    observer = undefined;
  });
}
