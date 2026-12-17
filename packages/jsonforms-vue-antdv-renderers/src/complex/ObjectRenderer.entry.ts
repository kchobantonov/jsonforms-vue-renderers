import type { JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { Button } from 'ant-design-vue';
import {
  objectControlTester,
  withRecursiveObject,
  type RecursiveObjectButton,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import NativeObjectRenderer from './ObjectRenderer.vue';

export const recursiveObjectButton: RecursiveObjectButton = {
  component: Button,
  props: { htmlType: 'button' },
};
export const ObjectRenderer = withRecursiveObject(NativeObjectRenderer, recursiveObjectButton);

export const objectRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ObjectRenderer,
  tester: objectControlTester,
};

export { objectRendererEntry as entry };
