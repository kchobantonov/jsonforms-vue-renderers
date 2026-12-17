import {
  SharedTemplateRenderer as TemplateRenderer,
  SharedSlotRenderer as SlotRenderer,
  unsupportedTemplateLayoutEntry,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { createPresentationRenderers } from '@chobantonov/jsonforms-vue-extended-renderers';
export { MarkupLabelRenderer, SpacerRenderer } from '@chobantonov/jsonforms-vue-extended-renderers';
import ImageViewRenderer from './ImageViewRenderer.vue';
import SeparatorRenderer from './SeparatorRenderer.vue';
export { ImageViewRenderer, SeparatorRenderer };
import type { JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { entry as agGridArrayRendererEntry } from './AgGridArrayControlRenderer.entry';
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
  TemplateLayoutRenderer,
  TemplateRenderer,
  VueTemplateLayoutRenderer,
};

export const advancedShadcnRenderers: JsonFormsRendererRegistryEntry[] = [
  ...createPresentationRenderers(SeparatorRenderer, ImageViewRenderer),
  agGridArrayRendererEntry,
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
  vueTemplateLayoutRendererEntry,
  templateLayoutRendererEntry,
  unsupportedTemplateLayoutEntry,
  templateRendererEntry,
  slotRendererEntry,
];

export * from './types';
