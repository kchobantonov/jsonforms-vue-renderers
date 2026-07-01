export { default as AllOfRenderer } from './AllOfRenderer.vue';
export { default as AnyOfRenderer } from './AnyOfRenderer.vue';
export { default as ArrayControlRenderer } from './ArrayControlRenderer.vue';
export { default as ObjectRenderer } from './ObjectRenderer.vue';
export { default as OneOfRenderer } from './OneOfRenderer.vue';

import { allOfRendererEntry } from './AllOfRenderer.entry';
import { anyOfRendererEntry } from './AnyOfRenderer.entry';
import { arrayControlRendererEntry } from './ArrayControlRenderer.entry';
import { objectRendererEntry } from './ObjectRenderer.entry';
import { oneOfDefaultRendererEntry } from './OneOfDefaultRenderer.entry';
import { oneOfRendererEntry } from './OneOfRenderer.entry';

export const complexRenderers = [
  allOfRendererEntry,
  anyOfRendererEntry,
  oneOfRendererEntry,
  oneOfDefaultRendererEntry,
  arrayControlRendererEntry,
  objectRendererEntry,
];

export {
  allOfRendererEntry,
  anyOfRendererEntry,
  arrayControlRendererEntry,
  objectRendererEntry,
  oneOfDefaultRendererEntry,
  oneOfRendererEntry,
};
