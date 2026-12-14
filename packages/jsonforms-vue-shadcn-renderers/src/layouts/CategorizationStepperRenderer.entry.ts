import {
  and,
  categorizationHasCategory,
  isCategorization,
  optionIs,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import CategorizationStepperRenderer from './CategorizationStepperRenderer.vue';

export const categorizationStepperRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: CategorizationStepperRenderer,
  tester: rankWith(
    3,
    and(isCategorization, categorizationHasCategory, optionIs('variant', 'stepper')),
  ),
};

export { categorizationStepperRendererEntry as entry };
