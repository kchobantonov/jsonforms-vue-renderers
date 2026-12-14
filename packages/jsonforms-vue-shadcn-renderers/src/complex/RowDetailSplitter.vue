<template>
  <ConfigProvider :dir="dir">
    <SplitterGroup
      class="jsonforms-shadcn-row-splitter"
      :direction="orientation === 'bottom' ? 'vertical' : 'horizontal'"
      :keyboard-resize-by="3"
      :style="visible ? undefined : { display: 'block', height: 'auto' }"
      @layout="rememberSize"
    >
      <SplitterPanel
        ref="tablePanel"
        class="jsonforms-shadcn-row-pane jsonforms-detail-table-region"
        style="overflow: auto"
        :min-size="25"
        :order="1"
      >
        <slot />
      </SplitterPanel>
      <SplitterResizeHandle
        v-show="resizable"
        class="jsonforms-detail-splitter"
        :disabled="!resizable"
        :aria-label="label"
        :aria-orientation="orientation === 'bottom' ? 'horizontal' : 'vertical'"
        @keydown.capture="resizeToBound"
      />
      <SplitterPanel
        v-if="visible"
        class="jsonforms-shadcn-row-pane"
        style="overflow: auto"
        :default-size="100 - tableSize"
        :min-size="25"
        :order="2"
      >
        <slot name="details" />
      </SplitterPanel>
    </SplitterGroup>
  </ConfigProvider>
</template>

<script setup lang="ts">
import { ConfigProvider, SplitterGroup, SplitterPanel, SplitterResizeHandle } from 'reka-ui';
import { ref, watchEffect } from 'vue';

const props = defineProps<{
  visible: boolean;
  orientation: 'right' | 'bottom';
  resizable: boolean;
  label: string;
  container?: HTMLElement;
}>();
const tableSize = ref(60);
const dir = ref<'ltr' | 'rtl'>('ltr');
const tablePanel = ref<InstanceType<typeof SplitterPanel>>();

function rememberSize(layout: number[]) {
  if (layout.length === 2) tableSize.value = layout[0];
}

function resizeToBound(event: KeyboardEvent) {
  if (event.key !== 'Home' && event.key !== 'End') return;
  // Home and End track the first pane's size in either text direction.
  event.preventDefault();
  tablePanel.value?.resize(event.key === 'Home' ? 25 : 75);
}

watchEffect((onCleanup) => {
  const container = props.container;
  if (!container || !props.visible) return;
  const updateDirection = () =>
    (dir.value = getComputedStyle(container).direction === 'rtl' ? 'rtl' : 'ltr');
  updateDirection();
  const observer = new MutationObserver(updateDirection);
  const directionOwner = container.closest('[dir]') ?? container.ownerDocument.documentElement;
  observer.observe(directionOwner, { attributeFilter: ['dir'] });
  onCleanup(() => observer.disconnect());
});
</script>

<style>
.jsonforms-shadcn-row-splitter {
  flex: 1 1 0;
  min-inline-size: 0;
  min-block-size: 0;
}
.jsonforms-shadcn-row-splitter > .jsonforms-shadcn-row-pane {
  min-inline-size: 0;
  min-block-size: 0;
}
</style>
