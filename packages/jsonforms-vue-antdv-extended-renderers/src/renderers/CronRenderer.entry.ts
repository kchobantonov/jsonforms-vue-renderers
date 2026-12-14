import { cronControlTester } from '@chobantonov/jsonforms-vue-extended-renderers';
import CronRenderer from './CronRenderer.vue';

export const entry = {
  renderer: CronRenderer,
  tester: cronControlTester,
};
