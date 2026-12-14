import { isAllOfControl, rankWith, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { withRecursiveObject } from '../util/recursiveObject';
import AllOfContent from './AllOfRenderer.vue';

export const AllOfRenderer = withRecursiveObject(AllOfContent);

export const allOfRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: AllOfRenderer,
  tester: rankWith(4, isAllOfControl),
};
