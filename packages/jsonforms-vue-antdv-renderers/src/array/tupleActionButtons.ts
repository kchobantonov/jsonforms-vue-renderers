import type { TupleActionButtons } from '@chobantonov/jsonforms-vue-extended-renderers';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons-vue';
import { Button } from 'ant-design-vue';
import ActionTooltip from '../components/ActionTooltip.vue';
import { detailButtons } from '../components/rowDetailButtons';

const iconButton = { htmlType: 'button', size: 'small', type: 'text', shape: 'circle' };

export const tupleActionButtons: TupleActionButtons = {
  component: Button,
  props: {
    add: iconButton,
    delete: { ...iconButton, danger: true },
    edit: iconButton,
  },
  icons: { add: PlusOutlined, delete: DeleteOutlined, edit: EditOutlined },
  tooltip: ActionTooltip,
  reveal: { type: 'link', size: 'small', htmlType: 'button' },
  confirmation: { cancel: detailButtons.cancel, accept: detailButtons.remove },
};
