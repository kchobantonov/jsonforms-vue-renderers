import { rankWith, uiTypeIs } from '@jsonforms/core';
import { SharedSlotRenderer as SlotRenderer } from '@chobantonov/jsonforms-vue-extended-renderers';

export const entry = {
  renderer: SlotRenderer,
  tester: rankWith(3, uiTypeIs('Slot')),
};
