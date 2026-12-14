import { getCurrentInstance, onBeforeUnmount, onMounted, watch } from 'vue';
import { createWebComponentFonts } from './inject-fonts';
import { installSlotSecurity, type SlotRules } from './slots';

export interface UseWebComponentChromeOptions {
  customStyle: () => string | undefined;
  fontNamespace?: string;
  bundledFonts?: string;
  fontStyleId?: string;
  customFontStyleId?: string;
  slotRules?: SlotRules;
}

export const useWebComponentChrome = ({
  customStyle,
  fontNamespace = 'jsonforms-vue',
  bundledFonts = '',
  fontStyleId,
  customFontStyleId,
  slotRules,
}: UseWebComponentChromeOptions): void => {
  const fonts = createWebComponentFonts(fontNamespace, fontStyleId, customFontStyleId);
  let host: Element | undefined;
  let disposeSlots: (() => void) | undefined;
  const updateFonts = () => {
    if (host) fonts.update(host.ownerDocument, bundledFonts, customStyle() ?? '');
  };

  onMounted(() => {
    const root = (getCurrentInstance()?.vnode.el as Node | undefined)?.getRootNode();
    if (!root || !('host' in root)) return;
    const shadowRoot = root as ShadowRoot;
    host = shadowRoot.host;
    host.addEventListener('jsonforms:document-change', updateFonts);
    disposeSlots = installSlotSecurity(shadowRoot, slotRules);
    updateFonts();
  });

  onBeforeUnmount(() => {
    host?.removeEventListener('jsonforms:document-change', updateFonts);
    disposeSlots?.();
    fonts.dispose();
  });

  watch(customStyle, updateFonts);
};
