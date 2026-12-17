<template>
  <Splitpanes
    ref="splitter"
    class="demo-splitter"
    :data-split="showData ? '' : undefined"
    :data-resizing="resizing ? '' : undefined"
    :horizontal="compact"
    :rtl="rtl"
    :dbl-click-splitter="false"
    @resize="onResize"
    @keydown="resizeWithKeyboard"
    @resized="resizing = false"
  >
    <Pane
      :id="primaryPaneId"
      class="demo-splitter-main"
      :class="{ panel: !showData }"
      :size="showData ? size : 100"
      :min-size="20"
      :max-size="showData ? 80 : 100"
    >
      <slot />
    </Pane>
    <Pane
      v-if="showData"
      class="demo-splitter-data"
      :size="100 - size"
      :min-size="20"
      :max-size="80"
    >
      <slot name="data" />
    </Pane>
  </Splitpanes>
</template>

<script setup lang="ts">
import { useSplitPanePair } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Pane, Splitpanes } from 'splitpanes';
import { computed, ref, useId, useTemplateRef, type ComponentPublicInstance } from 'vue';
import 'splitpanes/dist/splitpanes.css';
import { useDemoWorkspaceStacking } from '../app/useDemoWorkspaceStacking';

const props = defineProps<{ rtl: boolean; showData: boolean }>();
const resizing = ref(false);
const splitter = useTemplateRef<ComponentPublicInstance>('splitter');
const compact = useDemoWorkspaceStacking(computed(() => splitter.value?.$el));
const primaryPaneId = useId();
const { size, rememberSize, resizeWithKeyboard } = useSplitPanePair(splitter, 75, () => ({
  label: 'Resize form and data panes',
  primaryPaneId,
  enabled: props.showData && !compact.value,
  minSize: 20,
  maxSize: 80,
}));

function onResize(panes: { size: number }[]) {
  resizing.value = true;
  rememberSize(panes);
}
</script>

<style scoped>
.demo-splitter {
  height: auto;
}
.demo-splitter[data-split] {
  min-height: calc(100vh - 15rem);
}
.demo-splitter :deep(.splitpanes__pane) {
  height: auto;
  min-width: 0;
  overflow: visible;
}
.demo-splitter :deep(.splitpanes__splitter) {
  position: relative;
  z-index: 2;
  flex: 0 0 1px;
  background: transparent;

  &::before {
    position: absolute;
    inset: 0 -0.25rem;
    content: '';
  }
  &::after {
    position: absolute;
    inset: 0 var(--demo-divider-inset, 0);
    content: '';
    background: var(--demo-divider-color, var(--border));
    transition:
      inset 0.15s ease,
      background-color 0.15s ease;
  }
  &:hover,
  &:focus-visible {
    --demo-divider-inset: -0.1rem;
    --demo-divider-color: var(--brand);
  }
}
.demo-splitter[data-resizing] {
  --demo-divider-inset: -0.1rem;
  --demo-divider-color: var(--brand);
}

.demo-splitter :deep(.splitpanes__splitter[hidden]) {
  display: none;
}
</style>
