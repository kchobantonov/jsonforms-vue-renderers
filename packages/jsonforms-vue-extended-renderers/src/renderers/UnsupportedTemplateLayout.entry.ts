import { rankWith, uiTypeIs, type JsonFormsRendererRegistryEntry } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout } from '@jsonforms/vue';
import { defineComponent, h } from 'vue';
import type { TemplateLayout } from '../core/types';
import TemplateLayoutGate from './TemplateLayoutGate.vue';

const UnsupportedTemplateLayout = defineComponent({
  name: 'UnsupportedTemplateLayout',
  props: rendererProps<TemplateLayout>(),
  setup(props) {
    const { layout } = useJsonFormsLayout(props);
    return () => h(TemplateLayoutGate, { layout: layout.value });
  },
});

export const unsupportedTemplateLayoutEntry: JsonFormsRendererRegistryEntry = {
  renderer: UnsupportedTemplateLayout,
  tester: rankWith(1, uiTypeIs('TemplateLayout')),
};
