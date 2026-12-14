import type { Component } from 'vue';

export interface ChoiceCardsAppearance {
  surface: Component;
  surfaceProps?: Record<string, unknown>;
  button: Component;
  clearProps?: Record<string, unknown>;
  cancelProps?: Record<string, unknown>;
  confirmProps?: Record<string, unknown>;
}
