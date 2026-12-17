import { createRendererStyleContext } from '@chobantonov/jsonforms-vue-extended-renderers';
import { defaultStyles } from './defaultStyles';

export * from './defaultStyles';
export * from './styles';

export const { provideStyles, useStyles } = createRendererStyleContext(
  'jsonforms-shadcn-styles',
  defaultStyles,
);
