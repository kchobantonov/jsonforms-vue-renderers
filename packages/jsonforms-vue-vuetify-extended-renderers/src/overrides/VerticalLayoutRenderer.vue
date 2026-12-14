<template>
  <PortableLayout
    :layout-component="VRow"
    :item-component="VCol"
    :layout-props="{ noGutters: true }"
    v-if="usePortableLayout"
    v-bind="$props"
    :class="styles.verticalLayout.root"
    :item-class="styles.verticalLayout.item"
  />
  <NativeLayoutSlots v-else v-bind="$props" />
</template>

<script setup lang="ts">
import { VRow, VCol } from 'vuetify/components';
import { PortableLayout } from '@chobantonov/jsonforms-vue-extended-renderers';
import { hasPortableLayoutOptions } from '@chobantonov/jsonforms-vue-renderer-common';
import type { Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout } from '@jsonforms/vue';
import { useVuetifyLayout } from '@jsonforms/vue-vuetify';
import { computed } from 'vue';
import NativeLayoutSlots from './NativeLayoutSlots.vue';

const props = defineProps(rendererProps<Layout>());
const { layout, styles, appliedOptions } = useVuetifyLayout(useJsonFormsLayout(props));
const hasNativeLayoutOptions = computed(() =>
  Object.keys(appliedOptions.value.vuetify ?? {}).some((key) =>
    /^v-(container|row|col)(\[|$)/.test(key),
  ),
);
const usePortableLayout = computed(
  () =>
    !hasNativeLayoutOptions.value ||
    hasPortableLayoutOptions(layout.value.uischema, layout.value.config),
);
</script>
