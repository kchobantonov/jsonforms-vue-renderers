export { arrayControlRendererEntry } from '../complex/ArrayControlRenderer.entry';
import { createTupleRendererEntry } from '@chobantonov/jsonforms-vue-extended-renderers';

import TupleDetailDialog from './TupleDetailDialog.vue';

export const arrayRenderers = [createTupleRendererEntry(TupleDetailDialog)];
