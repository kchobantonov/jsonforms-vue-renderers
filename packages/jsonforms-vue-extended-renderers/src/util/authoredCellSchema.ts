import type { JsonSchema } from '@jsonforms/core';
import type { InjectionKey } from 'vue';

export const AuthoredCellSchema: InjectionKey<
  () => { path: string; schema: JsonSchema } | undefined
> = Symbol('jsonforms-vue:AuthoredCellSchema');
