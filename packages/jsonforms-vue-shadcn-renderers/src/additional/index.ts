import { markupLabelRendererEntry } from '@chobantonov/jsonforms-vue-extended-renderers';
export { default as LabelRenderer } from './LabelRenderer.vue';
export { default as ListWithDetailRenderer } from './ListWithDetailRenderer.vue';

import { labelRendererEntry } from './LabelRenderer.entry';
import { listWithDetailRendererEntry } from './ListWithDetailRenderer.entry';

export const additionalRenderers = [
  markupLabelRendererEntry,
  labelRendererEntry,
  listWithDetailRendererEntry,
];

export { labelRendererEntry, listWithDetailRendererEntry };
