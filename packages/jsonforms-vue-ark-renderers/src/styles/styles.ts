import type { UISchemaElement } from '@jsonforms/core';
import {
  resolveRendererStyles,
  type StyleContext,
  type Styles,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { inject } from 'vue';
import { defaultStyles } from './defaultStyles';

export type { StyleContext, Styles };

export const useStyles = (element?: UISchemaElement): Styles =>
  resolveRendererStyles(element, defaultStyles, inject<Styles>('styles', defaultStyles));
