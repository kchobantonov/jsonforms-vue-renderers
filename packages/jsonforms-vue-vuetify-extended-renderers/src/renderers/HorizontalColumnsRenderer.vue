<template>
  <HorizontalColumnsRenderer v-if="useColumns" v-bind="$props" />
  <BaseHorizontalRenderer v-else v-bind="$props" />
</template>
<script setup lang="ts">
import { type Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import {
  HorizontalLayoutRenderer as BaseHorizontalRenderer,
  useVuetifyLayout,
} from '@jsonforms/vue-vuetify';
import { computed } from 'vue';
import { HorizontalColumnsRenderer } from '@chobantonov/jsonforms-vue-extended-renderers';
const props = defineProps(rendererProps<Layout>());
const { layout, appliedOptions } = useVuetifyLayout(
  useJsonFormsLayout(props as RendererProps<Layout>),
);
const useColumns = computed(
  () =>
    layout.value.uischema.elements.some((element) => element.options?.columns !== undefined) ||
    (!appliedOptions.value.cols &&
      !appliedOptions.value.breakHorizontal &&
      !appliedOptions.value.vuetify),
);
</script>
