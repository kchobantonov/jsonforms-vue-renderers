import type { Component, InjectionKey } from 'vue';

export interface TupleDialogProps {
  open: boolean;
  title: string;
  showClear: boolean;
  clearDisabled: boolean;
  clearLabel: string;
  clearTitle: string;
  cancelLabel: string;
  cancelTitle?: string;
  applyLabel: string;
  applyTitle?: string;
  applyDisabled: boolean;
}

export const TupleDialogSurface: InjectionKey<Component> = Symbol('jsonforms:tuple-dialog-surface');

export type TupleActionKind = 'add' | 'delete' | 'edit';

export interface TupleActionButtons {
  component: Component;
  props: Record<TupleActionKind, Record<string, unknown>>;
  icons?: Record<TupleActionKind, Component>;
  tooltip?: Component;
  reveal?: Record<string, unknown>;
  confirmation?: {
    cancel: Record<string, unknown>;
    accept: Record<string, unknown>;
  };
}

export const TupleActionSurface: InjectionKey<TupleActionButtons> = Symbol(
  'jsonforms:tuple-action-surface',
);
