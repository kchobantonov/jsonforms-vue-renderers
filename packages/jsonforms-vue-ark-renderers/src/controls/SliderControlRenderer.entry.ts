import {
  and,
  isNumberControl,
  isRangeControl,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import SliderControlRenderer from './SliderControlRenderer.vue';




export const sliderControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: SliderControlRenderer,
  tester: rankWith(4, and(isRangeControl, isNumberControl)),
};

export { sliderControlRendererEntry as entry };
