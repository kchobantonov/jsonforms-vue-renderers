import type { InjectionKey } from 'vue';

export const IsDynamicPropertyContext: InjectionKey<boolean> = Symbol(
  'jsonforms-ark-is-dynamic-property',
);
