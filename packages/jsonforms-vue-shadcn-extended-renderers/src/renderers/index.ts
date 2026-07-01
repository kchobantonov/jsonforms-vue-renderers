import type { JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { entry as buttonRendererEntry } from './ButtonRenderer.entry';
import ButtonRenderer from './ButtonRenderer.vue';
import { entry as durationRendererEntry } from './DurationRenderer.entry';
import DurationRenderer from './DurationRenderer.vue';
import { entry as fileRendererEntry } from './FileRenderer.entry';
import FileRenderer from './FileRenderer.vue';
import { entry as nullControlRendererEntry } from './NullControlRenderer.entry';
import NullControlRenderer from './NullControlRenderer.vue';
import { entry as slotRendererEntry } from './SlotRenderer.entry';
import SlotRenderer from './SlotRenderer.vue';
import { entry as splitLayoutRendererEntry } from './SplitLayoutRenderer.entry';
import SplitLayoutRenderer from './SplitLayoutRenderer.vue';
import { entry as templateLayoutRendererEntry } from './TemplateLayoutRenderer.entry';
import TemplateLayoutRenderer from './TemplateLayoutRenderer.vue';
import { entry as templateRendererEntry } from './TemplateRenderer.entry';
import TemplateRenderer from './TemplateRenderer.vue';

export {
  ButtonRenderer,
  DurationRenderer,
  FileRenderer,
  NullControlRenderer,
  SlotRenderer,
  SplitLayoutRenderer,
  TemplateLayoutRenderer,
  TemplateRenderer,
};

export const advancedShadcnRenderers: JsonFormsRendererRegistryEntry[] = [
  buttonRendererEntry,
  durationRendererEntry,
  fileRendererEntry,
  nullControlRendererEntry,
  splitLayoutRendererEntry,
  templateLayoutRendererEntry,
  templateRendererEntry,
  slotRendererEntry,
];

export * from './types';
