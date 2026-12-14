import { rankWith, uiTypeIs, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';

import { SharedSlotRenderer as slotRenderer } from '@chobantonov/jsonforms-vue-extended-renderers';
export const entry: JsonFormsRendererRegistryEntry = {
  renderer: slotRenderer,
  tester: rankWith(2, uiTypeIs('Slot')),
};
