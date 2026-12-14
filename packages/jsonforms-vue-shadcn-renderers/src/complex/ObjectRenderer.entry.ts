import { isObjectControl, rankWith, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import {
  isConditionalObjectControl,
  withRecursiveObject,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import NativeObjectRenderer from './ObjectRenderer.vue';

export const ObjectRenderer = withRecursiveObject(NativeObjectRenderer);

const ordinary = rankWith(2, isObjectControl);
export const objectRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ObjectRenderer,
  tester: (ui, schema, context) =>
    isConditionalObjectControl(ui, schema, context) ? 5 : ordinary(ui, schema, context),
};

export { objectRendererEntry as entry };
