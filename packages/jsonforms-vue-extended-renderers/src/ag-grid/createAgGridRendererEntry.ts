import type { ControlElement, JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { defineComponent, h } from 'vue';
import { agGridArrayTester } from './agGridTester';
import AgGridArrayControl from './AgGridArrayControl.vue';
import type { GridPresentation } from './gridPresentation';

export function createAgGridRendererEntry(
  presentation: GridPresentation,
): JsonFormsRendererRegistryEntry {
  return {
    tester: agGridArrayTester,
    renderer: defineComponent({
      name: 'AgGridArrayRenderer',
      props: rendererProps<ControlElement>(),
      setup(props) {
        return () => h(AgGridArrayControl, { ...props, presentation });
      },
    }),
  };
}
