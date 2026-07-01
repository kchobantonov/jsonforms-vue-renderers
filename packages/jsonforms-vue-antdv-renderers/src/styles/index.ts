import { mergeRendererStyles, resolveRendererStyles } from '@chobantonov/jsonforms-vue-extended-renderers';
import { inject, provide } from 'vue';

import { defaultStyles } from './defaultStyles';
import type { StyleContext, Styles } from './styles';

export * from './defaultStyles';
export * from './styles';

const StylesSymbol = Symbol('jsonforms-antdv-styles');

export const provideStyles = (styles: Partial<Styles>) => {
  provide(StylesSymbol, mergeRendererStyles(defaultStyles, styles));
};

export const useStyles = (uischema?: StyleContext): Styles =>
  resolveRendererStyles(
    uischema,
    defaultStyles,
    inject<Styles>(StylesSymbol, defaultStyles),
  );
