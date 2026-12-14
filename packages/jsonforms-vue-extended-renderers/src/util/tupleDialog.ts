import type { Component, InjectionKey } from 'vue';

export interface TupleDialogProps {
  open: boolean;
  title: string;
  showClear: boolean;
  clearDisabled: boolean;
  clearLabel: string;
  clearTitle: string;
  cancelLabel: string;
  applyLabel: string;
  applyDisabled: boolean;
}

export const TupleDialogSurface: InjectionKey<Component> = Symbol('jsonforms:tuple-dialog-surface');
