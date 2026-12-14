import {
  mixedNumericIntentTests,
  numericDispatcherTests,
  numericTableTests,
  pendingTableDeletionTest,
} from '../../jsonforms-vue-extended-renderers/tests/support/numericDispatcher';
import { entry as integer } from '../src/controls/IntegerControlRenderer.entry';
import { entry as number } from '../src/controls/NumberControlRenderer.entry';
import { shadcnRenderers, shadcnCells } from '../src/renderers';
import { IsDynamicPropertyContext } from '../src/util/inject';

numericDispatcherTests([integer, number], IsDynamicPropertyContext);

numericTableTests(shadcnRenderers, shadcnCells);

mixedNumericIntentTests(shadcnRenderers);

pendingTableDeletionTest(shadcnRenderers, shadcnCells);
