import {
  and,
  optionIs,
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import TemplateLabelRenderer from './TemplateLabelRenderer.vue';

export const entry: JsonFormsRendererRegistryEntry = {
  renderer: TemplateLabelRenderer,
  tester: rankWith(2, and(uiTypeIs('Label'), optionIs('template', true))),
};
