<template>
  <VDefaultsProvider :disabled="!vuetifyProps('defaults')" :defaults="vuetifyProps('defaults')">
    <SharedVueTemplateLayout
      :layout="layout"
      :components="components"
      :directives="templateDirectives"
    />
  </VDefaultsProvider>
</template>

<script setup lang="ts">
import { rendererProps, useJsonFormsLayout } from '@jsonforms/vue';
import { useVuetifyLayout, ValidationIcon } from '@jsonforms/vue-vuetify';
import {
  SharedVueTemplateLayout,
  type TemplateLayout,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { defineAsyncComponent, type Component, type Directive } from 'vue';
import * as builtins from 'vuetify/components';
import * as directives from 'vuetify/directives';
import VPane from '../components/VPane.vue';
import VSplitpanes from '../components/VSplitpanes.vue';

const props = defineProps(rendererProps<TemplateLayout>());
const { layout, vuetifyProps } = useVuetifyLayout(useJsonFormsLayout(props));
const templateDirectives = directives as Record<string, Directive>;
const components: Record<string, Component> = {
  ...builtins,
  ValidationIcon,
  VPane,
  VSplitpanes,
  VMonacoEditor: defineAsyncComponent(() =>
    import('../components/VMonacoEditor').then(({ VMonacoEditor }) => VMonacoEditor),
  ),
};
</script>
