import CollectionPager from '../components/CollectionPager.vue';
export { arrayControlRendererEntry } from '../complex/ArrayControlRenderer.entry';
import { createTupleRendererEntry } from '@chobantonov/jsonforms-vue-extended-renderers';

import TupleDetailDialog from './TupleDetailDialog.vue';
import { tupleActionButtons } from './tupleActionButtons';
import CollectionRemoveDialog from '../components/CollectionRemoveDialog.vue';

export const arrayRenderers = [
  createTupleRendererEntry(
    TupleDetailDialog,
    CollectionRemoveDialog,
    tupleActionButtons,
    CollectionPager,
  ),
];
