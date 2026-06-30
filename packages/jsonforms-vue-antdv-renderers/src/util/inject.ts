import type { InjectionKey } from 'vue';

export const IsDynamicPropertyContext: InjectionKey<boolean> = Symbol(
  'jsonforms-antdv-is-dynamic-property',
);
