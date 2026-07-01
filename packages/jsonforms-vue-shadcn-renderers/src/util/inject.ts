import type { InjectionKey } from 'vue';

export const IsDynamicPropertyContext: InjectionKey<boolean> = Symbol(
  'jsonforms-shadcn-is-dynamic-property',
);
