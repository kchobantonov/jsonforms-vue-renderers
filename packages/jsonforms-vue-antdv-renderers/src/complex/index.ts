import { oneOfDropdownRendererEntry } from './OneOfDropdownRenderer.entry';
export { AllOfRenderer } from '@chobantonov/jsonforms-vue-extended-renderers';
export { default as AnyOfRenderer } from './AnyOfRenderer.vue';
export { default as ArrayControlRenderer } from './ArrayControlRenderer.vue';
export { default as MixedRenderer } from './MixedRenderer.vue';
export { ObjectRenderer } from './ObjectRenderer.entry';
export { default as OneOfRenderer } from './OneOfRenderer.vue';
export { default as OneOfTabRenderer } from './OneOfTabRenderer.vue';
export * from './components';

import { scalarCompositionRendererEntry } from '@chobantonov/jsonforms-vue-extended-renderers';
import { allOfRendererEntry } from './AllOfRenderer.entry';
import { anyOfRendererEntry } from './AnyOfRenderer.entry';
import { arrayControlRendererEntry } from './ArrayControlRenderer.entry';
import { mixedRendererEntry } from './MixedRenderer.entry';
import { objectRendererEntry } from './ObjectRenderer.entry';
import { oneOfRendererEntry } from './OneOfRenderer.entry';
import { oneOfTabRendererEntry } from './OneOfTabRenderer.entry';

export const complexRenderers = [
  allOfRendererEntry,
  anyOfRendererEntry,
  arrayControlRendererEntry,
  mixedRendererEntry,
  objectRendererEntry,
  oneOfDropdownRendererEntry,
  scalarCompositionRendererEntry,
  oneOfRendererEntry,
  oneOfTabRendererEntry,
];

export {
  allOfRendererEntry,
  anyOfRendererEntry,
  arrayControlRendererEntry,
  mixedRendererEntry,
  objectRendererEntry,
  oneOfRendererEntry,
  oneOfTabRendererEntry,
};
