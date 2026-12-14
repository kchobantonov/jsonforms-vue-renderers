import type { Component } from 'vue';

export interface ArrayChoiceButtons {
  component: Component;
  add: Record<string, unknown>;
  compact: Record<string, unknown>;
  feedback: Record<string, unknown>;
  closeIcon?: Component;
}
