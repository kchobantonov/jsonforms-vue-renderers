import { isObjectControl, rankWith, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { referencedRootTester } from '@chobantonov/jsonforms-vue-renderer-common';
import {
  isConditionalObjectControl,
  withRecursiveObject,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import NativeObjectRenderer from './ObjectRenderer.vue';

export const ObjectRenderer = withRecursiveObject(NativeObjectRenderer);

const ordinary = rankWith(2, referencedRootTester(isObjectControl));
export const objectRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ObjectRenderer,
  tester: (ui, schema, context) =>
    isConditionalObjectControl(ui, schema, context) ? 5 : ordinary(ui, schema, context),
};

export { objectRendererEntry as entry };
