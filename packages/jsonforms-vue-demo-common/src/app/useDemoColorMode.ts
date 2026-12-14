import { computed, onBeforeUnmount, watch, type Ref } from 'vue';
import type { DemoMode } from './demoFormHost';
import { useDemoMediaQuery } from './useDemoMediaQuery';

function syncDocumentTheme(enabled: boolean) {
  for (const element of [document.documentElement, document.body]) {
    element.classList.toggle('app-dark', enabled);
    element.style.colorScheme = enabled ? 'dark' : 'light';
  }
}

export function useDemoColorMode(mode: Readonly<Ref<DemoMode>>) {
  const systemDark = useDemoMediaQuery('(prefers-color-scheme: dark)');
  const dark = computed(() => (mode.value === 'system' ? systemDark.value : mode.value === 'dark'));

  watch(dark, syncDocumentTheme, { immediate: true });
  onBeforeUnmount(() => syncDocumentTheme(false));

  return dark;
}
