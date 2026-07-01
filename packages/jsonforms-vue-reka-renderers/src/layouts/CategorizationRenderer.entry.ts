import {
  and,
  categorizationHasCategory,
  isCategorization,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import CategorizationRenderer from './CategorizationRenderer.vue';

export const categorizationRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: CategorizationRenderer,
  tester: rankWith(2, and(isCategorization, categorizationHasCategory)),
};

export { categorizationRendererEntry as entry };
