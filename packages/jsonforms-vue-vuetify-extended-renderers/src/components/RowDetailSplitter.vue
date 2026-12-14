<template>
  <div class="jsonforms-vuetify-row-detail-splitter" :data-split="visible ? '' : undefined">
    <VSplitPanePair
      :label="label"
      :split="visible"
      :stacked="stacked ?? false"
      :orientation="orientation"
      :resizable="resizable"
      :initial-size="initialSize"
      :min-size="minSize"
      :max-size="maxSize"
      pane-class="overflow-auto"
      primary-class="jsonforms-detail-table-region"
    >
      <slot />
      <template #details><slot name="details" /></template>
    </VSplitPanePair>
  </div>
</template>

<script setup lang="ts">
import {
  defaultDetailPaneSizes,
  type DetailPaneOptions,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import VSplitPanePair from './VSplitPanePair.vue';

withDefaults(defineProps<DetailPaneOptions>(), defaultDetailPaneSizes);
</script>

<style scoped>
.jsonforms-vuetify-row-detail-splitter {
  flex: 1 1 0;
  min-inline-size: 0;
  min-block-size: 0;
}

.jsonforms-vuetify-row-detail-splitter[data-split] :deep(> .jsonforms-vuetify-split-pane-pair) {
  block-size: 100%;
}
</style>
