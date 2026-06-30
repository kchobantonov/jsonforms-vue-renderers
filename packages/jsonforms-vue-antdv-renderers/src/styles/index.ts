import merge from 'lodash/merge';
import { inject, provide } from 'vue';

import { defaultStyles } from './defaultStyles';
import type { StyleContext, Styles } from './styles';

export * from './defaultStyles';
export * from './styles';

const StylesSymbol = Symbol('jsonforms-antdv-styles');

export const provideStyles = (styles: Partial<Styles>) => {
  provide(StylesSymbol, merge({}, defaultStyles, styles));
};

export const useStyles = (_uischema?: StyleContext): Styles =>
  inject<Styles>(StylesSymbol, defaultStyles);
