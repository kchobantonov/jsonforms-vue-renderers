import type { UISchemaElement } from '@jsonforms/core';

export interface Styles {
  control: {
    root: string;
    label: string;
    input: string;
    description: string;
    error: string;
  };
  verticalLayout: {
    root: string;
    item: string;
  };
  horizontalLayout: {
    root: string;
    item: string;
  };
  group: {
    root: string;
    label: string;
    item: string;
    bare: string;
    alignLeft: string;
  };
  arrayList: {
    root: string;
    toolbar: string;
    title: string;
    addButton: string;
    noData: string;
    item: string;
    itemHeader: string;
    itemLabel: string;
    itemContent: string;
    itemMoveUp: string;
    itemMoveDown: string;
    itemDelete: string;
  };
  label: {
    root: string;
  };
  categorization: {
    root: string;
  };
}

export type StyleContext = UISchemaElement | undefined;
