import {
  and,
  hasOption,
  not,
  optionIs,
  or,
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
  type LabelElement,
} from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { defineComponent, h, type Component } from 'vue';
import MarkupLabelRenderer from './MarkupLabelRenderer.vue';

const tester = rankWith(
  3,
  and(
    uiTypeIs('Label'),
    not(optionIs('template', true)),
    or(hasOption('markup'), hasOption('typography'), optionIs('interpolate', true)),
  ),
);

export const markupLabelRendererEntry: JsonFormsRendererRegistryEntry = {
  tester,
  renderer: MarkupLabelRenderer,
};

export function createMarkupLabelRendererEntry(
  typography?: Component,
  typographyClass?: string,
): JsonFormsRendererRegistryEntry {
  return {
    tester,
    renderer: defineComponent({
      props: rendererProps<LabelElement>(),
      setup(props) {
        return () => h(MarkupLabelRenderer, { ...props, typography, typographyClass });
      },
    }),
  };
}
