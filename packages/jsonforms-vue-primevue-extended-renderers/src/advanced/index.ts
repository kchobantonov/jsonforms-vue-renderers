import { presentationRenderers } from '@chobantonov/jsonforms-vue-extended-renderers';
export {
  SpacerRenderer,
  ImageViewRenderer,
  SeparatorRenderer,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  and,
  or,
  optionIs,
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import {
  isDataProviderSelectControl,
  isBase64FileControl,
  isDurationControl,
  colorControlTester,
  isNullControl,
  langIs,
  monacoControlTester,
  optionVariantIs,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import ButtonRenderer from './ButtonRenderer.vue';
import DataProviderRenderer from './DataProviderRenderer.vue';
import DataProviderSelectRenderer from './DataProviderSelectRenderer.vue';
import DurationControlRenderer from './DurationControlRenderer.vue';
import ColorControlRenderer from './ColorControlRenderer.vue';
import FileControlRenderer from './FileControlRenderer.vue';
import NullControlRenderer from './NullControlRenderer.vue';
import MonacoRenderer from './MonacoRenderer.vue';
import ResolvedJsonForms from './ResolvedJsonForms.vue';
import SlotRenderer from './SlotRenderer.vue';
import SplitLayoutRenderer from './SplitLayoutRenderer.vue';
import TemplateLabelRenderer from './TemplateLabelRenderer.vue';
import TemplateLayoutRenderer from './TemplateLayoutRenderer.vue';
import TemplateRenderer from './TemplateRenderer.vue';
import VueTemplateLayoutRenderer from './VueTemplateLayoutRenderer.vue';

export {
  ButtonRenderer,
  DataProviderRenderer,
  DataProviderSelectRenderer,
  DurationControlRenderer,
  ColorControlRenderer,
  FileControlRenderer,
  NullControlRenderer,
  MonacoRenderer,
  ResolvedJsonForms,
  SlotRenderer,
  SplitLayoutRenderer,
  TemplateLabelRenderer,
  TemplateLayoutRenderer,
  TemplateRenderer,
  VueTemplateLayoutRenderer,
};

export const advancedPrimeVueRenderers: JsonFormsRendererRegistryEntry[] = [
  ...presentationRenderers,
  { renderer: ColorControlRenderer, tester: colorControlTester },
  { renderer: ButtonRenderer, tester: rankWith(2, uiTypeIs('Button')) },
  {
    renderer: DataProviderRenderer,
    tester: rankWith(1, uiTypeIs('DataProvider')),
  },
  {
    renderer: DataProviderSelectRenderer,
    tester: rankWith(11, isDataProviderSelectControl),
  },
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
    renderer: MonacoRenderer,
    tester: monacoControlTester,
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
    tester: rankWith(
      3,
      and(uiTypeIs('TemplateLayout'), langIs('ractive', { matchMissingDefault: true })),
    ),
  },
  {
    renderer: TemplateLabelRenderer,
    tester: rankWith(2, and(uiTypeIs('Label'), optionIs('template', true))),
  },
  {
    renderer: VueTemplateLayoutRenderer,
    tester: rankWith(4, and(uiTypeIs('TemplateLayout'), langIs('vue'))),
  },
  { renderer: TemplateRenderer, tester: rankWith(3, uiTypeIs('Template')) },
  { renderer: SlotRenderer, tester: rankWith(3, uiTypeIs('Slot')) },
];

export * from './composition';
export * from './types';
