import type { RowDetailButtons } from '@chobantonov/jsonforms-vue-extended-renderers';
import { CloseOutlined, FullscreenExitOutlined, FullscreenOutlined } from '@ant-design/icons-vue';
import { Button } from 'ant-design-vue';

export const detailButtons = {
  component: Button,
  trigger: { htmlType: 'button', size: 'small' },
  cancel: { htmlType: 'button' },
  apply: { htmlType: 'button', type: 'primary' },
  header: {
    props: { htmlType: 'button', type: 'text', shape: 'circle', size: 'small' },
    maximize: FullscreenOutlined,
    restore: FullscreenExitOutlined,
    close: CloseOutlined,
  },
} satisfies RowDetailButtons;
