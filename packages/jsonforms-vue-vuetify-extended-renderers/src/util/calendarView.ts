import type { InjectionKey, Ref } from 'vue';

export const calendarViewKey: InjectionKey<Readonly<Ref<'day' | 'month' | 'year'>>> =
  Symbol('calendar picker view');
