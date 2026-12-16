import type { TupleActionButtons } from '@chobantonov/jsonforms-vue-extended-renderers';
import { VBtn } from 'vuetify/components';
import ActionTooltip from '../components/ActionTooltip.vue';
import { detailButtons } from '../components/rowDetailButtons';

const iconButton = { type: 'button', size: 'small', variant: 'text' };

export const tupleActionButtons: TupleActionButtons = {
  component: VBtn,
  props: {
    add: { ...iconButton, icon: '$plus' },
    delete: { ...iconButton, icon: '$delete', color: 'error' },
    edit: { ...iconButton, icon: '$edit' },
  },
  tooltip: ActionTooltip,
  reveal: { type: 'button', variant: 'text', size: 'small' },
  confirmation: { cancel: detailButtons.cancel, accept: detailButtons.remove },
};
