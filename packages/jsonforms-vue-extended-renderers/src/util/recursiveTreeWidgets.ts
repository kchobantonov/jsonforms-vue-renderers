import type { Component, InjectionKey } from 'vue';

export interface RecursiveTreeWidgets {
  button: Component;
  buttonProps: Record<'action' | 'link' | 'danger' | 'submit', Record<string, unknown>>;
  input: Component;
  inputProps?: Record<string, unknown>;
  inputModel?: 'modelValue' | 'value';
}

export const recursiveTreeWidgets: InjectionKey<RecursiveTreeWidgets | undefined> =
  Symbol('Recursive tree widgets');
