import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { parseBoolean, parseMode } from './parse';

const schemeAttribute = 'data-jsonforms-color-scheme';

export function useWebComponentPresentation(
  props: { mode?: unknown; dark?: unknown; rtl?: boolean | string },
  fallbackMode?: () => unknown,
) {
  const instance = getCurrentInstance();
  const systemDark = ref(false);
  const rtlEnabled = computed(() => parseBoolean(props.rtl, false));
  const darkOverride = computed(() => {
    const legacy = parseBoolean(props.dark, undefined);
    if (legacy !== undefined) return legacy;
    const mode = parseMode(props.mode ?? fallbackMode?.());
    return mode === 'system' ? undefined : mode === 'dark';
  });
  const effectiveDark = computed(() => darkOverride.value ?? systemDark.value);

  let host: Element | undefined;
  let query: MediaQueryList | undefined;

  function updateScheme(event: MediaQueryListEvent) {
    systemDark.value = event.matches;
  }

  function syncHostScheme() {
    host?.setAttribute(schemeAttribute, effectiveDark.value ? 'dark' : 'light');
  }

  function bindScheme() {
    query?.removeEventListener('change', updateScheme);
    const document = host?.ownerDocument ?? (instance?.vnode.el as Node | undefined)?.ownerDocument;
    query = document?.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');
    systemDark.value = query?.matches ?? false;
    query?.addEventListener('change', updateScheme);
  }

  onMounted(() => {
    const root = (instance?.vnode.el as Node | undefined)?.getRootNode();
    if (root && 'host' in root) host = (root as ShadowRoot).host;
    host?.addEventListener('jsonforms:document-change', bindScheme);
    bindScheme();
    syncHostScheme();
  });
  watch(effectiveDark, syncHostScheme);
  onBeforeUnmount(() => {
    query?.removeEventListener('change', updateScheme);
    host?.removeEventListener('jsonforms:document-change', bindScheme);
    host?.removeAttribute(schemeAttribute);
  });

  return { darkOverride, effectiveDark, rtlEnabled };
}
