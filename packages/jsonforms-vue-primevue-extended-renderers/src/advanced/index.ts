import {
  and,
  or,
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import {
  isBase64FileControl,
  isDurationControl,
  isNullControl,
  optionVariantIs,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import ButtonRenderer from './ButtonRenderer.vue';
import DurationControlRenderer from './DurationControlRenderer.vue';
import FileControlRenderer from './FileControlRenderer.vue';
import NullControlRenderer from './NullControlRenderer.vue';
import ResolvedJsonForms from './ResolvedJsonForms.vue';
import SlotRenderer from './SlotRenderer.vue';
import SplitLayoutRenderer from './SplitLayoutRenderer.vue';
import TemplateLayoutRenderer from './TemplateLayoutRenderer.vue';
import TemplateRenderer from './TemplateRenderer.vue';

export {
  ButtonRenderer,
  DurationControlRenderer,
  FileControlRenderer,
  NullControlRenderer,
  ResolvedJsonForms,
  SlotRenderer,
  SplitLayoutRenderer,
  TemplateLayoutRenderer,
  TemplateRenderer,
};

export const advancedPrimeVueRenderers: JsonFormsRendererRegistryEntry[] = [
  { renderer: ButtonRenderer, tester: rankWith(2, uiTypeIs('Button')) },
  {
    renderer: DurationControlRenderer,
    tester: rankWith(3, isDurationControl),
  },
  {
    renderer: FileControlRenderer,
    tester: rankWith(3, isBase64FileControl),
  },
  {
    renderer: NullControlRenderer,
    tester: rankWith(3, isNullControl),
  },
  {
    renderer: SplitLayoutRenderer,
    tester: rankWith(
      5,
      and(
        or(uiTypeIs('HorizontalLayout'), uiTypeIs('VerticalLayout')),
        optionVariantIs('splitter'),
      ),
    ),
  },
  {
    renderer: TemplateLayoutRenderer,
    tester: rankWith(3, uiTypeIs('TemplateLayout')),
  },
  { renderer: TemplateRenderer, tester: rankWith(3, uiTypeIs('Template')) },
  { renderer: SlotRenderer, tester: rankWith(3, uiTypeIs('Slot')) },
];

export * from './composition';
export * from './types';
