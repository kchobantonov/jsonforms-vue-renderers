import type { InjectionKey } from 'vue';

interface RecursiveTreeNavigation {
  label(path: string): string;
  select(path: string): Promise<void>;
}

export const recursiveTreeNavigation: InjectionKey<RecursiveTreeNavigation> = Symbol(
  'Recursive tree navigation',
);
