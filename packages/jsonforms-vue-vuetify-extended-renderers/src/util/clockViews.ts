import type { ClockView } from '@chobantonov/jsonforms-vue-renderer-common';
import type { InjectionKey, Ref } from 'vue';

export const clockViewsKey: InjectionKey<Readonly<Ref<ClockView[] | undefined>>> =
  Symbol('clock picker views');

export const clockCanFinishKey: InjectionKey<Readonly<Ref<boolean>>> = Symbol(
  'clock selection can finish',
);
