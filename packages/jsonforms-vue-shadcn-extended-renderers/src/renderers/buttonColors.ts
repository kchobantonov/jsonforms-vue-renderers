import {
  toButtonSemanticColor,
  type ButtonSemanticColor,
} from '@chobantonov/jsonforms-vue-extended-renderers';

export const semanticColorClassMap: Record<ButtonSemanticColor, string> = {
  primary: 'jsonforms-shadcn-button-primary',
  secondary: 'jsonforms-shadcn-button-outline',
  alternative: 'jsonforms-shadcn-button-secondary',
  success: 'jsonforms-shadcn-button-success',
  warning: 'jsonforms-shadcn-button-warning',
  error: 'jsonforms-shadcn-button-danger',
};

export const mapButtonColorToShadcnClass = (color: unknown): string => {
  const semanticColor = toButtonSemanticColor(color);
  return semanticColorClassMap[semanticColor ?? 'primary'];
};
