import type { ClockView } from '@chobantonov/jsonforms-vue-renderer-common';
import { provide, shallowRef, type InjectionKey, type Ref } from 'vue';

export const clockViewsKey: InjectionKey<Readonly<Ref<ClockView[] | undefined>>> =
  Symbol('clock picker views');

export const clockCanFinishKey: InjectionKey<Readonly<Ref<boolean>>> = Symbol(
  'clock selection can finish',
);

type ClockDraftContext = {
  pending: Ref<boolean>;
  staged: Readonly<Ref<boolean>>;
};

export const clockDraftKey: InjectionKey<ClockDraftContext> = Symbol('clock draft');

export function provideClockDraftPending(staged: Readonly<Ref<boolean>>) {
  const pending = shallowRef(false);
  provide(clockDraftKey, { pending, staged });
  return pending;
}
