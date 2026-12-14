import {
  mixedNumericIntentTests,
  numericDispatcherTests,
  numericTableTests,
  pendingTableDeletionTest,
} from '../../jsonforms-vue-extended-renderers/tests/support/numericDispatcher';
import { entry as integer } from '../src/controls/IntegerControlRenderer.entry';
import { entry as number } from '../src/controls/NumberControlRenderer.entry';
import { shadcnRenderers, shadcnCells } from '../src/renderers';
import MixedTypeSelect from '../src/complex/components/MixedTypeSelect.vue';
import { IsDynamicPropertyContext } from '../src/util/inject';

numericDispatcherTests([integer, number], IsDynamicPropertyContext);

numericTableTests(shadcnRenderers, shadcnCells);

mixedNumericIntentTests(shadcnRenderers, (view, type) => {
  view.getComponent(MixedTypeSelect).vm.$emit('change', type);
});

pendingTableDeletionTest(shadcnRenderers, shadcnCells);
