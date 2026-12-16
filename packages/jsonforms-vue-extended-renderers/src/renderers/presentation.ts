import { rankWith, uiTypeIs, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import SpacerRenderer from './SpacerRenderer.vue';
import LinkRenderer from './LinkRenderer.vue';
import ImageViewRenderer from './ImageViewRenderer.vue';
import SeparatorRenderer from './SeparatorRenderer.vue';
import HorizontalColumnsRenderer from './HorizontalColumnsRenderer.vue';
export { SpacerRenderer, ImageViewRenderer, SeparatorRenderer, HorizontalColumnsRenderer };
type PresentationEntry<Renderer> = Omit<JsonFormsRendererRegistryEntry, 'renderer'> & {
  renderer: Renderer;
};

export const spacerRendererEntry: PresentationEntry<typeof SpacerRenderer> = {
  tester: rankWith(1, uiTypeIs('Spacer')),
  renderer: SpacerRenderer,
};
export const imageViewRendererEntry: PresentationEntry<typeof ImageViewRenderer> = {
  tester: rankWith(1, uiTypeIs('ImageView')),
  renderer: ImageViewRenderer,
};
export const separatorRendererEntry: PresentationEntry<typeof SeparatorRenderer> = {
  tester: rankWith(1, uiTypeIs('Separator')),
  renderer: SeparatorRenderer,
};
const linkRendererEntry = { tester: rankWith(1, uiTypeIs('Link')), renderer: LinkRenderer };

export function createPresentationRenderers(
  separator: JsonFormsRendererRegistryEntry['renderer'] = SeparatorRenderer,
  imageView: JsonFormsRendererRegistryEntry['renderer'] = ImageViewRenderer,
): JsonFormsRendererRegistryEntry[] {
  return [
    spacerRendererEntry,
    { ...imageViewRendererEntry, renderer: imageView },
    linkRendererEntry,
    { ...separatorRendererEntry, renderer: separator },
  ];
}

export const presentationRenderers = createPresentationRenderers();

export { default as PortableLayout } from './PortableLayout.vue';
export { hasPortableLayoutOptions } from '@chobantonov/jsonforms-vue-renderer-common';
