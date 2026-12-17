<template>
  <div ref="workspace" class="example-workspace-split">
    <VSplitPanePair
      label="Resize form and data panes"
      :split="showData"
      :initial-size="75"
      :min-size="20"
      :max-size="80"
      :stacked="narrow"
    >
      <slot />
      <template #details>
        <slot name="data" />
      </template>
    </VSplitPanePair>
  </div>
</template>

<script setup lang="ts">
import { VSplitPanePair } from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';
import { useDemoWorkspaceStacking } from '@chobantonov/jsonforms-vue-demo-common';
import { useTemplateRef } from 'vue';

defineProps<{ showData: boolean }>();
const narrow = useDemoWorkspaceStacking(useTemplateRef<HTMLElement>('workspace'));
</script>

<style scoped>
.example-workspace-split :deep(.jsonforms-vuetify-split-pane-pair > .splitpanes__pane) {
  height: auto;
  overflow: visible;
}
</style>
