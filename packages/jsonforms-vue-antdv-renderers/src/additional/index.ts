import {
  rankWith,
  uiTypeIs,
  type LabelElement,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsLabel,
  type RendererProps,
} from '@jsonforms/vue';
import { Typography } from 'ant-design-vue';
import { defineComponent, h } from 'vue';

import { useAntdvLabel } from '../util';

export const LabelRenderer = defineComponent({
  name: 'antdv-label-renderer',
  props: rendererProps<LabelElement>(),
  setup(props: RendererProps<LabelElement>) {
    const input = useAntdvLabel(useJsonFormsLabel(props));

    return () =>
      input.label.value.visible
        ? h(
            Typography.Text,
            {
              class: input.styles.label.root,
              ...input.antdvProps('TypographyText'),
            },
            () => input.label.value.text,
          )
        : null;
  },
});

export const labelRendererEntry: JsonFormsRendererRegistryEntry = {
  renderer: LabelRenderer,
  tester: rankWith(1, uiTypeIs('Label')),
};

export const additionalRenderers = [labelRendererEntry];
