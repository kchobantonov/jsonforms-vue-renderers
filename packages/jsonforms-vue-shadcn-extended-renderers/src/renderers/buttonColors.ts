import {
  toButtonSemanticColor,
  type ButtonSemanticColor,
} from '@chobantonov/jsonforms-vue-extended-renderers';

const appearances = {
  primary: { variant: 'default' },
  secondary: { variant: 'outline' },
  alternative: { variant: 'secondary' },
  success: { variant: 'default', accent: 'jsonforms-shadcn-button-success' },
  warning: { variant: 'outline', accent: 'jsonforms-shadcn-button-warning' },
  error: { variant: 'destructive' },
} as const satisfies Record<ButtonSemanticColor, { variant: string; accent?: string }>;

export const mapButtonAppearance = (color: unknown) =>
  appearances[toButtonSemanticColor(color) ?? 'primary'];
