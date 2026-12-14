import type { Component } from 'vue';

export interface RowDetailButtons {
  component: Component;
  trigger: Record<string, unknown>;
  cancel: Record<string, unknown>;
  apply: Record<string, unknown>;
  remove?: Record<string, unknown>;
  header?: {
    props: Record<string, unknown>;
    maximize: Component;
    restore: Component;
    close: Component;
    resize?: Component;
  };
}
