<template>
  <Splitpanes
    ref="splitter"
    class="demo-splitter"
    :data-resizing="resizing ? '' : undefined"
    :horizontal="compact"
    :rtl="rtl"
    :dbl-click-splitter="false"
    @resize="onResize"
    @keydown="resizeWithKeyboard"
    @resized="resizing = false"
  >
    <Pane class="demo-splitter-main" :size="size" :min-size="20" :max-size="80">
      <slot />
    </Pane>
    <Pane class="demo-splitter-data" :size="100 - size" :min-size="20" :max-size="80">
      <slot name="data" />
    </Pane>
  </Splitpanes>
</template>

<script setup lang="ts">
import { useSplitPanePair } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Pane, Splitpanes } from 'splitpanes';
import { ref, useTemplateRef, type ComponentPublicInstance } from 'vue';
import 'splitpanes/dist/splitpanes.css';
import { useDemoMediaQuery } from '../app/useDemoMediaQuery';

defineProps<{ rtl: boolean }>();
const resizing = ref(false);
const compact = useDemoMediaQuery('(max-width: 700px)');
const splitter = useTemplateRef<ComponentPublicInstance>('splitter');
const { size, rememberSize, resizeWithKeyboard } = useSplitPanePair(splitter, 75, () => ({
  label: 'Resize form and data panes',
  enabled: !compact.value,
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

@media (max-width: 700px) {
  .demo-splitter :deep(.splitpanes__splitter) {
    display: none;
  }
}
</style>
