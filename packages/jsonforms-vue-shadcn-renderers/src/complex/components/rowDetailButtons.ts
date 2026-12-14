import type { RowDetailButtons } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';

export const detailButtons = {
  component: Button,
  trigger: { type: 'button', size: 'sm', variant: 'outline' },
  cancel: { type: 'button', variant: 'outline' },
  apply: { type: 'button' },
} satisfies RowDetailButtons;
