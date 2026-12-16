import type { TupleActionButtons } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { PencilIcon, PlusIcon, Trash2Icon } from '@lucide/vue';
import ActionTooltip from '../components/ActionTooltip.vue';
import { detailButtons } from '../components/rowDetailButtons';

const iconButton = { type: 'button', size: 'icon-xs', variant: 'ghost' };

export const tupleActionButtons: TupleActionButtons = {
  component: Button,
  props: {
    add: iconButton,
    delete: { ...iconButton, variant: 'destructive' },
    edit: iconButton,
  },
  icons: { add: PlusIcon, delete: Trash2Icon, edit: PencilIcon },
  tooltip: ActionTooltip,
  reveal: { type: 'button', variant: 'ghost', size: 'sm' },
  confirmation: { cancel: detailButtons.cancel, accept: detailButtons.remove },
};
