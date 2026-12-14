import type { RowDetailButtons } from '@chobantonov/jsonforms-vue-extended-renderers';
import { VBtn } from 'vuetify/components';

export const detailButtons = {
  component: VBtn,
  trigger: { type: 'button', size: 'small', variant: 'outlined' },
  cancel: { type: 'button', variant: 'text' },
  apply: { type: 'button', color: 'primary', variant: 'flat' },
} satisfies RowDetailButtons;
