import type { UISchemaElement } from '@jsonforms/core';
import merge from 'lodash/merge';
import { inject, provide, type InjectionKey } from 'vue';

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

export const mergeRendererStyles = (defaultStyles: Styles, styles?: Partial<Styles>): Styles =>
  merge({}, defaultStyles, styles);

export const resolveRendererStyles = (
  element: UISchemaElement | undefined,
  defaultStyles: Styles,
  userStyles: Styles | undefined,
): Styles => {
  const base = userStyles ?? defaultStyles;
  const overrides = element?.options?.styles;
  return overrides ? merge(createEmptyStyles(), base, overrides) : base;
};

export function createRendererStyleContext(name: string, defaultStyles: Styles) {
  const key: InjectionKey<Styles> = Symbol(name);
  return {
    provideStyles(styles: Partial<Styles>) {
      provide(key, mergeRendererStyles(defaultStyles, styles));
    },
    useStyles(element?: StyleContext) {
      return resolveRendererStyles(element, defaultStyles, inject(key, defaultStyles));
    },
  };
}
