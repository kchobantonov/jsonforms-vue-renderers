import {
  SharedTemplateRenderer as TemplateRenderer,
  SharedSlotRenderer as SlotRenderer,
  unsupportedTemplateLayoutEntry,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { presentationRenderers } from '@chobantonov/jsonforms-vue-extended-renderers';
export {
  SpacerRenderer,
  ImageViewRenderer,
  SeparatorRenderer,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { entry as buttonRendererEntry } from './ButtonRenderer.entry';
import ButtonRenderer from './ButtonRenderer.vue';
import { entry as colorRendererEntry } from './ColorRenderer.entry';
import { entry as cronRendererEntry } from './CronRenderer.entry';
import CronRenderer from './CronRenderer.vue';
import ColorRenderer from './ColorRenderer.vue';
import { entry as dataProviderRendererEntry } from './DataProviderRenderer.entry';
import DataProviderRenderer from './DataProviderRenderer.vue';
import { entry as dataProviderSelectRendererEntry } from './DataProviderSelectRenderer.entry';
import DataProviderSelectRenderer from './DataProviderSelectRenderer.vue';
import { entry as durationRendererEntry } from './DurationRenderer.entry';
import DurationRenderer from './DurationRenderer.vue';
import { entry as fileRendererEntry } from './FileRenderer.entry';
import FileRenderer from './FileRenderer.vue';
import { entry as signatureControlRendererEntry } from './SignatureControlRenderer.entry';
import SignatureControlRenderer from './SignatureControlRenderer.vue';
import { entry as monacoRendererEntry } from './MonacoRenderer.entry';
import MonacoRenderer from './MonacoRenderer.vue';
import { entry as nullControlRendererEntry } from './NullControlRenderer.entry';
import NullControlRenderer from './NullControlRenderer.vue';
import { entry as slotRendererEntry } from './SlotRenderer.entry';
import { entry as splitLayoutRendererEntry } from './SplitLayoutRenderer.entry';
import SplitLayoutRenderer from './SplitLayoutRenderer.vue';
import { entry as templateLabelRendererEntry } from './TemplateLabelRenderer.entry';
import TemplateLabelRenderer from './TemplateLabelRenderer.vue';
import { entry as templateLayoutRendererEntry } from './TemplateLayoutRenderer.entry';
import TemplateLayoutRenderer from './TemplateLayoutRenderer.vue';
import { entry as templateRendererEntry } from './TemplateRenderer.entry';
import { entry as vueTemplateLayoutRendererEntry } from './VueTemplateLayoutRenderer.entry';
import VueTemplateLayoutRenderer from './VueTemplateLayoutRenderer.vue';

export {
  ButtonRenderer,
  ColorRenderer,
  CronRenderer,
  DataProviderRenderer,
  DataProviderSelectRenderer,
  DurationRenderer,
  FileRenderer,
  SignatureControlRenderer,
  MonacoRenderer,
  NullControlRenderer,
  SlotRenderer,
  SplitLayoutRenderer,
  TemplateLabelRenderer,
  TemplateLayoutRenderer,
  TemplateRenderer,
  VueTemplateLayoutRenderer,
};

export const advancedShadcnRenderers: JsonFormsRendererRegistryEntry[] = [
  ...presentationRenderers,
  buttonRendererEntry,
  colorRendererEntry,
  cronRendererEntry,
  dataProviderRendererEntry,
  dataProviderSelectRendererEntry,
  durationRendererEntry,
  fileRendererEntry,
  signatureControlRendererEntry,
  monacoRendererEntry,
  nullControlRendererEntry,
  splitLayoutRendererEntry,
  templateLabelRendererEntry,
  vueTemplateLayoutRendererEntry,
  templateLayoutRendererEntry,
  unsupportedTemplateLayoutEntry,
  templateRendererEntry,
  slotRendererEntry,
];

export * from './types';
