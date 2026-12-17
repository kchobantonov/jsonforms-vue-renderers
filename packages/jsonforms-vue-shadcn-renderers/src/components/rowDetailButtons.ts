import type { RowDetailButtons } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Maximize2Icon, Minimize2Icon, MoveDiagonalIcon, XIcon } from '@lucide/vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import DetailActionHint from './DetailActionHint.vue';

export const detailButtons: Required<RowDetailButtons> = {
  component: Button,
  trigger: { type: 'button', size: 'sm', variant: 'outline' },
  cancel: { type: 'button', variant: 'outline' },
  apply: { type: 'button' },
  remove: { type: 'button', variant: 'destructive' },
  hint: DetailActionHint,
  header: {
    props: { type: 'button', variant: 'ghost', size: 'icon-xs' },
    maximize: Maximize2Icon,
    restore: Minimize2Icon,
    close: XIcon,
    resize: MoveDiagonalIcon,
  },
};
