import type { Component } from 'vue';

export interface RowDetailButtons {
  component: Component;
  trigger: Record<string, unknown>;
  cancel: Record<string, unknown>;
  apply: Record<string, unknown>;
}
