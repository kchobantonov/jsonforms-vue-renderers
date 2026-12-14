<template>
  <VSplitpanes
    class="example-workspace-split"
    :class="{ 'is-stacked': narrow }"
    :horizontal="narrow"
  >
    <VPane class="example-workspace-form" :size="showData ? 75 : 100" :min-size="20">
      <slot />
    </VPane>
    <VPane v-if="showData" class="example-workspace-data" :size="25" :min-size="20">
      <slot name="data" />
    </VPane>
  </VSplitpanes>
</template>

<script setup lang="ts">
import { useDisplay } from 'vuetify';
import { VPane, VSplitpanes } from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';

defineProps<{ showData: boolean }>();
const { smAndDown: narrow } = useDisplay();
</script>

<style scoped>
.example-workspace-split {
  height: auto;
}

.example-workspace-split :deep(> .splitpanes__pane) {
  height: auto;
  min-width: 0;
  overflow: visible;
}

.example-workspace-split :deep(> .splitpanes__splitter) {
  z-index: 2;
}

.example-workspace-split.is-stacked :deep(> .splitpanes__splitter) {
  display: none;
}
</style>
