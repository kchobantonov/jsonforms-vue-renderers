<template>
  <ResizablePanelGroup
    ref="splitter"
    class="demo-splitter"
    :data-split="showData ? '' : undefined"
    :direction="compact ? 'vertical' : 'horizontal'"
    :dir="rtl ? 'rtl' : 'ltr'"
  >
    <SplitterPanel
      ref="mainPane"
      data-slot="resizable-panel"
      class="demo-splitter-main"
      :class="{ 'panel demo-panel': !showData }"
      :default-size="showData ? mainSize : 100"
      :min-size="20"
      @resize="rememberSize"
    >
      <slot />
    </SplitterPanel>
    <ResizableHandle
      v-show="showData && !compact"
      :disabled="!showData || compact"
      class="demo-splitter-handle"
      aria-label="Resize form and data panels"
    />
    <ResizablePanel v-if="showData" class="demo-splitter-data" :default-size="25" :min-size="20">
      <slot name="data" />
    </ResizablePanel>
  </ResizablePanelGroup>
</template>

<script setup lang="ts">
import { useDemoWorkspaceStacking } from '@chobantonov/jsonforms-vue-demo-common';
import { SplitterPanel } from 'reka-ui';
import { computed, nextTick, useTemplateRef, watch } from 'vue';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@jsonforms-vue-shadcn-ui/resizable';

const props = defineProps<{ rtl: boolean; showData: boolean }>();
const splitter = useTemplateRef<InstanceType<typeof ResizablePanelGroup>>('splitter');
const compact = useDemoWorkspaceStacking(computed(() => splitter.value?.$el));
const mainPane = useTemplateRef<InstanceType<typeof SplitterPanel>>('mainPane');
let mainSize = 75;

function rememberSize(size: number) {
  if (props.showData && size < 100) mainSize = size;
}

watch(
  () => props.showData,
  async (showData) => {
    if (!showData) return;
    const size = mainSize;
    await nextTick();
    if (props.showData) mainPane.value?.resize(size);
  },
);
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
