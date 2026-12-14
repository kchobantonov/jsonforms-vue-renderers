import type { ControlElement, JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { defineComponent, h, type Component } from 'vue';
import { recursiveTreeOptions } from '@chobantonov/jsonforms-vue-renderer-common';
import RecursiveTreeRenderer from './RecursiveTreeRenderer.vue';

export function createRecursiveTreeRendererEntry(
  arrayRenderer: Component,
): JsonFormsRendererRegistryEntry {
  return {
    tester: (ui) => (recursiveTreeOptions(ui) ? 30 : -1),
    renderer: defineComponent({
      props: rendererProps<ControlElement>(),
      setup(props) {
        return () => h(RecursiveTreeRenderer, { ...props, arrayRenderer });
      },
    }),
  };
}
