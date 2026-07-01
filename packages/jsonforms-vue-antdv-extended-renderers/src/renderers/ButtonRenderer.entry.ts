import { rankWith, uiTypeIs } from '@jsonforms/core';
import ButtonRenderer from './ButtonRenderer.vue';

export const entry = {
  renderer: ButtonRenderer,
  tester: rankWith(2, uiTypeIs('Button')),
};
