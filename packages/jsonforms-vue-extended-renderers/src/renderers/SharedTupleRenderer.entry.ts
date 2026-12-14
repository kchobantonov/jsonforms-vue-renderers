import type { ControlElement, JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { defineComponent, h, provide, type Component } from 'vue';
import {
  TupleActionSurface,
  TupleDialogSurface,
  type TupleActionButtons,
} from '../util/tupleDialog';
import { tupleTester } from '@chobantonov/jsonforms-vue-renderer-common';
import SharedTupleRenderer from './SharedTupleRenderer.vue';

export const tupleRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: SharedTupleRenderer,
  tester: tupleTester,
};

export function createTupleRendererEntry(
  dialog: Component,
  deleteDialog?: Component,
  actions?: TupleActionButtons,
  pager?: Component,
): JsonFormsRendererRegistryEntry {
  return {
    tester: tupleTester,
    renderer: defineComponent({
      props: rendererProps<ControlElement>(),
      setup(props) {
        provide(TupleDialogSurface, dialog);
        if (actions) provide(TupleActionSurface, actions);
        return () => h(SharedTupleRenderer, { ...props, deleteDialog, pager });
      },
    }),
  };
}
