import {
  createMonacoPalette,
  monacoBaseColors,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { onBeforeUnmount, watch } from 'vue';
import { TokenizationRegistry } from './monacoTokenizationRegistry.js';

export function useDemoMonacoPalette(dark: () => boolean) {
  let palette: ReturnType<typeof createMonacoPalette> | undefined;
  const update = (dark: boolean) => palette?.update(monacoBaseColors(dark), dark);
  watch(dark, update);
  onBeforeUnmount(() => palette?.dispose());

  return (surface: HTMLElement | null) => {
    if (!surface) return;
    palette = createMonacoPalette(surface, TokenizationRegistry);
    update(dark());
  };
}
