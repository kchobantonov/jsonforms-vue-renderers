import { usePaneStacking } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { Ref } from 'vue';

export function useDemoWorkspaceStacking(frame: Readonly<Ref<HTMLElement | null | undefined>>) {
  return usePaneStacking(frame, (width) => width <= 700);
}
