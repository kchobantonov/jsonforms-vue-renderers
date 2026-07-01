import { rankWith, uiTypeIs } from '@jsonforms/core';
import SlotRenderer from './SlotRenderer.vue';

export const entry = {
  renderer: SlotRenderer,
  tester: rankWith(3, uiTypeIs('Slot')),
};
