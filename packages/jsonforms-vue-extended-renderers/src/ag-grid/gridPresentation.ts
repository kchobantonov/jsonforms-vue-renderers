import type { useJsonFormsArrayControl } from '@jsonforms/vue';
import type { Component, ComputedRef, CSSProperties, HTMLAttributes } from 'vue';
import type { RowDetailButtons } from '../components/rowDetailButtons';

export interface GridCollectionComponents {
  Toggle: Component;
  Feedback: Component;
  Pager: Component;
  RemoveDialog: Component;
  DetailPanes?: Component;
  buttons: RowDetailButtons;
}

export interface GridPresentation extends GridCollectionComponents {
  Alert: Component;
  AddIcon: Component;
  RemoveIcon: Component;
  addButtonProps: Record<string, unknown>;
  removeButtonProps: Record<string, unknown>;
  usePresentation: (input: ReturnType<typeof useJsonFormsArrayControl>) => {
    appliedOptions: ComputedRef<Record<string, unknown>>;
    buttonOptions: (name: string) => Record<string, unknown>;
    gridOptions: () => Record<string, unknown>;
    styles: {
      arrayList: {
        root?: HTMLAttributes['class'];
        toolbar?: HTMLAttributes['class'];
        title?: HTMLAttributes['class'];
        addButton?: HTMLAttributes['class'];
        itemDelete?: HTMLAttributes['class'];
      };
    };
    colors: ComputedRef<CSSProperties>;
  };
}
