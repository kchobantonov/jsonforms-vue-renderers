import type { UISchemaElement } from '@jsonforms/core';
import merge from 'lodash/merge';

export type StyleContext = UISchemaElement;

export interface Styles {
  control: {
    root?: string;
    label?: string;
    input?: string;
    error?: string;
    description?: string;
  };
  verticalLayout: {
    root?: string;
    item?: string;
  };
  horizontalLayout: {
    root?: string;
    item?: string;
  };
  group: {
    root?: string;
    label?: string;
    item?: string;
    bare?: string;
    alignLeft?: string;
  };
  arrayList: {
    root?: string;
    toolbar?: string;
    title?: string;
    validationIcon?: string;
    container?: string;
    addButton?: string;
    label?: string;
    noData?: string;
    item?: string;
    itemContainer?: string;
    itemHeader?: string;
    itemLabel?: string;
    itemContent?: string;
    itemMoveUp?: string;
    itemMoveDown?: string;
    itemDelete?: string;
  };
  listWithDetail: {
    root?: string;
    toolbar?: string;
    addButton?: string;
    label?: string;
    noData?: string;
    item?: string;
    itemLabel?: string;
    itemContent?: string;
    itemMoveUp?: string;
    itemMoveDown?: string;
    itemDelete?: string;
  };
  label: {
    root?: string;
  };
  categorization: {
    root?: string;
  };
}

export const createEmptyStyles = (): Styles => ({
  control: {},
  verticalLayout: {},
  horizontalLayout: {},
  group: {},
  arrayList: {},
  listWithDetail: {},
  label: {},
  categorization: {},
});

export const mergeRendererStyles = (
  defaultStyles: Styles,
  styles?: Partial<Styles>,
): Styles => merge({}, defaultStyles, styles);

export const resolveRendererStyles = (
  element: UISchemaElement | undefined,
  defaultStyles: Styles,
  userStyles: Styles | undefined,
): Styles => {
  if (!element?.options?.styles) {
    return userStyles ?? defaultStyles;
  }
  const styles = createEmptyStyles();
  merge(styles, userStyles ?? defaultStyles);
  merge(styles, element.options.styles);
  return styles;
};
