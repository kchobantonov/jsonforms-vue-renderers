import type { ArrayChoiceButtons } from '@chobantonov/jsonforms-vue-extended-renderers';
import { VBtn } from 'vuetify/components';

export const arrayChoiceButtons = {
  component: VBtn,
  add: { type: 'button', variant: 'outlined', size: 'small' },
  compact: { type: 'button', icon: '$close', variant: 'text', size: 'x-small' },
  feedback: { type: 'button', variant: 'text', size: 'small', color: 'error' },
} satisfies ArrayChoiceButtons;
