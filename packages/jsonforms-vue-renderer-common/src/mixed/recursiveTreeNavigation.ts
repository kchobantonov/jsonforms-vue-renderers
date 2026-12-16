import type { InjectionKey } from 'vue';

interface RecursiveTreeNavigation {
  label(path: string | readonly string[]): string;
  select(path: string | readonly string[]): Promise<void>;
}

export const recursiveTreeNavigation: InjectionKey<RecursiveTreeNavigation> = Symbol(
  'Recursive tree navigation',
);
