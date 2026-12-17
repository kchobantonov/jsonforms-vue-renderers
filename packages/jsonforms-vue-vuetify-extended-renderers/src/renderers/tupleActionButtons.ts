import type { TupleActionButtons } from '@chobantonov/jsonforms-vue-extended-renderers';
import { defineComponent, h } from 'vue';
import { VBtn, VIcon } from 'vuetify/components';
import ActionTooltip from '../components/ActionTooltip.vue';
import { detailButtons } from '../components/rowDetailButtons';
import { useIcons } from '../icons';

const iconButton = { type: 'button', size: 'small', variant: 'text', icon: true };
const DeleteIcon = defineComponent({
  setup() {
    const icons = useIcons();
    return () => h(VIcon, { icon: icons.current.value.itemDelete });
  },
});

export const tupleActionButtons: TupleActionButtons = {
  component: VBtn,
  props: {
    add: iconButton,
    delete: { ...iconButton, color: 'error' },
    edit: iconButton,
  },
  icons: {
    add: () => h(VIcon, { icon: '$plus' }),
    delete: DeleteIcon,
    edit: () => h(VIcon, { icon: '$edit' }),
  },
  tooltip: ActionTooltip,
  reveal: { type: 'button', variant: 'text', size: 'small' },
  confirmation: { cancel: detailButtons.cancel, accept: detailButtons.remove },
};
