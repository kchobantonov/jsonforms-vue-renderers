import type { InjectionKey } from 'vue';

export const IsDynamicPropertyContext: InjectionKey<boolean> = Symbol(
  'jsonforms-reka-is-dynamic-property',
);
