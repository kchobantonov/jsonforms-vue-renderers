import { rankWith, uiTypeIs, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import SpacerRenderer from './SpacerRenderer.vue';
import LinkRenderer from './LinkRenderer.vue';
import ImageViewRenderer from './ImageViewRenderer.vue';
import SeparatorRenderer from './SeparatorRenderer.vue';
import HorizontalColumnsRenderer from './HorizontalColumnsRenderer.vue';
export { SpacerRenderer, ImageViewRenderer, SeparatorRenderer, HorizontalColumnsRenderer };
export const spacerRendererEntry = {
  tester: rankWith(1, uiTypeIs('Spacer')),
  renderer: SpacerRenderer,
};
export const imageViewRendererEntry = {
  tester: rankWith(1, uiTypeIs('ImageView')),
  renderer: ImageViewRenderer,
};
export const separatorRendererEntry = {
  tester: rankWith(1, uiTypeIs('Separator')),
  renderer: SeparatorRenderer,
};
export const presentationRenderers: JsonFormsRendererRegistryEntry[] = [
  spacerRendererEntry,
  imageViewRendererEntry,
  { tester: rankWith(1, uiTypeIs('Link')), renderer: LinkRenderer },
  separatorRendererEntry,
];

export { default as PortableLayout } from './PortableLayout.vue';
export { hasPortableLayoutOptions } from '@chobantonov/jsonforms-vue-renderer-common';
