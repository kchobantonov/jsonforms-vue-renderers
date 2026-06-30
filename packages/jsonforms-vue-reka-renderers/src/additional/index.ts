import {
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
  type LabelElement,
} from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsLabel,
  type RendererProps,
} from '@jsonforms/vue';
import { defineComponent, h } from 'vue';
import { useRekaLabel } from '../util';

export const LabelRenderer = defineComponent({
  name: 'reka-label-renderer',
  props: rendererProps<LabelElement>(),
  setup(props: RendererProps<LabelElement>) {
    const input = useRekaLabel(useJsonFormsLabel(props));

    return () =>
      input.label.value.visible
        ? h(
            'div',
            {
              class: input.styles.label.root,
              ...input.rekaProps('Label'),
            },
            input.label.value.text,
          )
        : null;
  },
});

export const labelRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: LabelRenderer,
  tester: rankWith(1, uiTypeIs('Label')),
};

export const additionalRenderers = [labelRendererEntry];
