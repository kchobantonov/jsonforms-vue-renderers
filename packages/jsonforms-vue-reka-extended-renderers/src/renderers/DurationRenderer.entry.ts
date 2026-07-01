import { rankWith } from '@jsonforms/core';
import { isDurationControl } from '@chobantonov/jsonforms-vue-extended-renderers';
import DurationRenderer from './DurationRenderer.vue';

export const entry = {
  renderer: DurationRenderer,
  tester: rankWith(3, isDurationControl),
};
