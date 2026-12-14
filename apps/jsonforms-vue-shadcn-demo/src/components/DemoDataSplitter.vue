<template>
  <ResizablePanelGroup
    class="demo-splitter"
    :data-split="showData ? '' : undefined"
    :direction="compact ? 'vertical' : 'horizontal'"
    :dir="rtl ? 'rtl' : 'ltr'"
  >
    <ResizablePanel
      class="demo-splitter-main"
      :class="{ 'panel demo-panel': !showData }"
      :default-size="showData ? 75 : 100"
      :min-size="20"
    >
      <slot />
    </ResizablePanel>
    <ResizableHandle
      v-if="showData && !compact"
      class="demo-splitter-handle"
      aria-label="Resize form and data panels"
    />
    <ResizablePanel v-if="showData" class="demo-splitter-data" :default-size="25" :min-size="20">
      <slot name="data" />
    </ResizablePanel>
  </ResizablePanelGroup>
</template>

<script setup lang="ts">
import { useDemoMediaQuery } from '@chobantonov/jsonforms-vue-demo-common';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from './ui/resizable';

defineProps<{ rtl: boolean; showData: boolean }>();
const compact = useDemoMediaQuery('(max-width: 700px)');
</script>

<style scoped>
.demo-splitter[data-split] {
  min-height: calc(100vh - 15rem);
}

.demo-splitter-handle {
  width: 0.3rem;
  background: var(--border);
}

.demo-splitter-handle:focus-visible,
.demo-splitter-handle:hover {
  background: var(--brand);
}
</style>
