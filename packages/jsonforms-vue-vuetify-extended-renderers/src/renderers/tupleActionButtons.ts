import type { TupleActionButtons } from '@chobantonov/jsonforms-vue-extended-renderers';
import { VBtn } from 'vuetify/components';

const iconButton = { type: 'button', size: 'small', variant: 'text' };

export const tupleActionButtons = {
  component: VBtn,
  props: {
    add: { ...iconButton, icon: '$plus' },
    delete: { ...iconButton, icon: '$delete', color: 'error' },
    edit: { ...iconButton, icon: '$edit' },
  },
} satisfies TupleActionButtons;
