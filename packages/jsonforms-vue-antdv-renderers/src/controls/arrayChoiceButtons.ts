import type { ArrayChoiceButtons } from '@chobantonov/jsonforms-vue-extended-renderers';
import { CloseOutlined } from '@ant-design/icons-vue';
import { Button } from 'ant-design-vue';

export const arrayChoiceButtons = {
  component: Button,
  add: { htmlType: 'button', size: 'small' },
  compact: { htmlType: 'button', type: 'text', shape: 'circle', size: 'small' },
  feedback: { htmlType: 'button', type: 'link', size: 'small', danger: true },
  closeIcon: CloseOutlined,
} satisfies ArrayChoiceButtons;
