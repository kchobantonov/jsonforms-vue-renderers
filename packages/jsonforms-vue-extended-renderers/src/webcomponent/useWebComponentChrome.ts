/**
 * Framework-agnostic shadow-DOM "chrome" for a JSON Forms web component:
 *  - extracts `@font-face` rules from the shadow root (and any custom style) and
 *    re-injects them into the document head so fonts actually load
 *  - installs slot-security validation on the shadow root
 *
 * The custom style element itself is expected to be rendered by the calling
 * component's template (inside the shadow DOM); this composable only handles the
 * font extraction for it.
 */

import {
  getCurrentInstance,
  onBeforeUnmount,
  onMounted,
  watch,
} from 'vue';
import { extractAndInjectFonts } from './inject-fonts';
import { installSlotSecurity, type SlotRules } from './slots';

export interface UseWebComponentChromeOptions {
  /** Accessor for the current custom style CSS (so fonts can be extracted). */
  customStyle: () => string | undefined;
  /** Id for the injected font-face style element extracted from the shadow root. */
  fontStyleId?: string;
  /** Id for the injected font-face style element extracted from the custom style. */
  customFontStyleId?: string;
  /** Slot-security rules (defaults to {@link defaultSlotRules} when omitted). */
  slotRules?: SlotRules;
}

export const useWebComponentChrome = (
  options: UseWebComponentChromeOptions,
): void => {
  const {
    customStyle,
    fontStyleId = 'jsonforms-fonts',
    customFontStyleId = 'jsonforms-fonts-custom',
    slotRules,
  } = options;

  let disposeSlots: (() => void) | undefined;

  onMounted(() => {
    const vm = getCurrentInstance();
    const root = vm?.vnode?.el?.getRootNode?.();

    if (root) {
      extractAndInjectFonts(root, fontStyleId);
      if (root instanceof ShadowRoot) {
        disposeSlots = installSlotSecurity(root, slotRules);
      }
    }

    const css = customStyle();
    if (css) {
      extractAndInjectFonts(css, customFontStyleId);
    }
  });

  onBeforeUnmount(() => disposeSlots?.());

  watch(
    () => customStyle(),
    (css) => {
      if (css) extractAndInjectFonts(css, customFontStyleId);
    },
  );
};
