<template>
  <ResizablePanelGroup
    class="demo-splitter"
    :direction="compact ? 'vertical' : 'horizontal'"
    :dir="rtl ? 'rtl' : 'ltr'"
  >
    <ResizablePanel class="demo-splitter-main" :default-size="75" :min-size="20">
      <slot />
    </ResizablePanel>
    <ResizableHandle
      v-if="!compact"
      class="demo-splitter-handle"
      aria-label="Resize form and data panels"
    />
    <ResizablePanel class="demo-splitter-data" :default-size="25" :min-size="20">
      <slot name="data" />
    </ResizablePanel>
  </ResizablePanelGroup>
</template>

<script setup lang="ts">
import { useDemoMediaQuery } from '@chobantonov/jsonforms-vue-demo-common';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from './ui/resizable';

defineProps<{ rtl: boolean }>();
const compact = useDemoMediaQuery('(max-width: 700px)');
</script>

<style scoped>
.demo-splitter {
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
