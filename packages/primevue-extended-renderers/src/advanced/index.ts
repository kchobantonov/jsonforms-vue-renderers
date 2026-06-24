import {
  and,
  formatIs,
  isStringControl,
  or,
  rankWith,
  schemaMatches,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
  type UISchemaElement,
} from '@jsonforms/core';
import ButtonRenderer from './ButtonRenderer.vue';
import DurationControlRenderer from './DurationControlRenderer.vue';
import FileControlRenderer from './FileControlRenderer.vue';
import NullControlRenderer from './NullControlRenderer.vue';
import SlotRenderer from './SlotRenderer.vue';
import SplitLayoutRenderer from './SplitLayoutRenderer.vue';
import TemplateLayoutRenderer from './TemplateLayoutRenderer.vue';
import TemplateRenderer from './TemplateRenderer.vue';

export {
  ButtonRenderer,
  DurationControlRenderer,
  FileControlRenderer,
  NullControlRenderer,
  SlotRenderer,
  SplitLayoutRenderer,
  TemplateLayoutRenderer,
  TemplateRenderer,
};

const hasVariant = (uischema: UISchemaElement) =>
  (uischema as { options?: { variant?: string } }).options?.variant?.toLowerCase() ===
  'splitter';
const fileSchema = schemaMatches(
  (schema) =>
    schema.type === 'string' &&
    (schema.format === 'binary' ||
      schema.format === 'byte' ||
      (schema as { contentEncoding?: string }).contentEncoding === 'base64'),
);

export const advancedPrimeVueRenderers: JsonFormsRendererRegistryEntry[] = [
  { renderer: ButtonRenderer, tester: rankWith(2, uiTypeIs('Button')) },
  {
    renderer: DurationControlRenderer,
    tester: rankWith(3, and(isStringControl, formatIs('duration'))),
  },
  {
    renderer: FileControlRenderer,
    tester: rankWith(3, and(uiTypeIs('Control'), fileSchema)),
  },
  {
    renderer: NullControlRenderer,
    tester: rankWith(
      3,
      and(uiTypeIs('Control'), schemaMatches((schema) => schema.type === 'null')),
    ),
  },
  {
    renderer: SplitLayoutRenderer,
    tester: rankWith(
      5,
      and(or(uiTypeIs('HorizontalLayout'), uiTypeIs('VerticalLayout')), hasVariant),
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
