import {
  hasOption,
  isObjectArrayControl,
  isPrimitiveArrayControl,
  optionIs,
  or,
  rankWith,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import ArrayControlRenderer from './ArrayControlRenderer.vue';

const supportedArray = or(isObjectArrayControl, isPrimitiveArrayControl);
const defaultTester = rankWith(3, supportedArray);
const forcedTableTester = rankWith(
  5,
  or(
    optionIs('table', true),
    optionIs('format', 'table'),
    hasOption('columnDefs'),
    hasOption('rowDetail'),
  ),
);

export const arrayControlRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: ArrayControlRenderer,
  tester: (uischema, schema, context) =>
    supportedArray(uischema, schema, context)
      ? Math.max(
          defaultTester(uischema, schema, context),
          forcedTableTester(uischema, schema, context),
        )
      : -1,
};

export { arrayControlRendererEntry as entry };
