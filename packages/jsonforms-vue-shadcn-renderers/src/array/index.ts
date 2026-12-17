import RowDetailSplitter from '../complex/RowDetailSplitter.vue';
import ArrayCollectionFeedback from '../components/ArrayCollectionFeedback.vue';
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import { detailButtons } from '../components/rowDetailButtons';
import CollectionPager from '../components/CollectionPager.vue';
export { arrayControlRendererEntry } from '../complex/ArrayControlRenderer.entry';
import {
  createTupleRendererEntry,
  type GridCollectionComponents,
} from '@chobantonov/jsonforms-vue-extended-renderers';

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

export const shadcnGridCollectionComponents: GridCollectionComponents = {
  Feedback: ArrayCollectionFeedback,
  Toggle: ArrayPanelToggle,
  Pager: CollectionPager,
  RemoveDialog: CollectionRemoveDialog,
  buttons: detailButtons,
  DetailPanes: RowDetailSplitter,
};
