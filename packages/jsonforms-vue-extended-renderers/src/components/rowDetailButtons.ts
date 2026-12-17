import type { Component, InjectionKey, ShallowRef } from 'vue';

export const detailActionHint: InjectionKey<ShallowRef<symbol | undefined>> =
  Symbol('detailActionHint');

export interface RowDetailButtons {
  component: Component;
  trigger: Record<string, unknown>;
  rowAction?: Component;
  panelToggle?: Component;
  cancel: Record<string, unknown>;
  apply: Record<string, unknown>;
  remove?: Record<string, unknown>;
  hint?: Component;
  header?: {
    props: Record<string, unknown>;
    maximize: Component;
    restore: Component;
    close: Component;
    resize?: Component;
  };
}
