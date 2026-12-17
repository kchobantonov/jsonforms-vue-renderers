import type { RowDetailButtons } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  CloseOutlined,
  ExpandOutlined,
  FullscreenExitOutlined,
  FullscreenOutlined,
} from '@ant-design/icons-vue';
import { Button } from 'ant-design-vue';
import DetailActionHint from './DetailActionHint.vue';

export const detailButtons: RowDetailButtons & Required<Pick<RowDetailButtons, 'remove'>> = {
  component: Button,
  trigger: { htmlType: 'button', size: 'small' },
  cancel: { htmlType: 'button' },
  apply: { htmlType: 'button', type: 'primary' },
  remove: { htmlType: 'button', danger: true },
  hint: DetailActionHint,
  header: {
    props: { htmlType: 'button', type: 'text', shape: 'circle', size: 'small' },
    maximize: FullscreenOutlined,
    restore: FullscreenExitOutlined,
    close: CloseOutlined,
    resize: ExpandOutlined,
  },
};
