<template>
  <PortableLayout
    :layout-component="VRow"
    :item-component="VCol"
    :layout-props="{ noGutters: true }"
    v-if="usePortableLayout"
    v-bind="$props"
  />
  <NativeLayoutSlots v-else-if="hasLayoutParts(layout.uischema)" v-bind="$props" />
  <BaseHorizontalRenderer v-else v-bind="$props" />
</template>
<script setup lang="ts">
import { VRow, VCol } from 'vuetify/components';
import { type Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import {
  HorizontalLayoutRenderer as BaseHorizontalRenderer,
  useVuetifyLayout,
} from '@jsonforms/vue-vuetify';
import { computed } from 'vue';
import { hasLayoutParts, PortableLayout } from '@chobantonov/jsonforms-vue-extended-renderers';
import { hasPortableLayoutOptions } from '@chobantonov/jsonforms-vue-renderer-common';
import NativeLayoutSlots from '../overrides/NativeLayoutSlots.vue';
const props = defineProps(rendererProps<Layout>());
const { layout, appliedOptions } = useVuetifyLayout(
  useJsonFormsLayout(props as RendererProps<Layout>),
);
const usePortableLayout = computed(
  () =>
    hasPortableLayoutOptions(layout.value.uischema, layout.value.config) ||
    (!appliedOptions.value.cols &&
      !appliedOptions.value.breakHorizontal &&
      !appliedOptions.value.vuetify),
);
</script>
