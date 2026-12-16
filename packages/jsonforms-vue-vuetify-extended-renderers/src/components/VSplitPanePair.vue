<template>
  <VSplitpanes
    ref="splitter"
    class="jsonforms-vuetify-split-pane-pair"
    :style="stacked ? { display: 'block' } : undefined"
    :horizontal="horizontal"
    :dbl-click-splitter="false"
    @resize="rememberSize"
    @keydown="resizeWithKeyboard"
  >
    <VPane
      :id="primaryPaneId"
      :class="[paneClass, primaryClass]"
      :size="split ? size : 100"
      :min-size="minSize"
      :max-size="split ? maxSize : 100"
    >
      <slot />
    </VPane>
    <VPane
      v-if="split"
      :class="paneClass"
      :size="100 - size"
      :min-size="100 - maxSize"
      :max-size="100 - minSize"
    >
      <slot name="details" />
    </VPane>
  </VSplitpanes>
</template>

<script setup lang="ts">
import { useSplitPanePair } from '@chobantonov/jsonforms-vue-extended-renderers';
import { computed, useId, useTemplateRef, type ComponentPublicInstance } from 'vue';
import VPane from './VPane.vue';
import VSplitpanes from './VSplitpanes.vue';

defineOptions({ inheritAttrs: false });
const props = withDefaults(
  defineProps<{
    label: string;
    initialSize: number;
    minSize: number;
    maxSize: number;
    stacked: boolean;
    split?: boolean;
    orientation?: 'right' | 'bottom';
    resizable?: boolean;
    paneClass?: string;
    primaryClass?: string;
  }>(),
  { split: true, resizable: true },
);
const horizontal = computed(() => props.stacked || props.orientation === 'bottom');
const splitter = useTemplateRef<ComponentPublicInstance>('splitter');
const primaryPaneId = useId();
const { size, rememberSize, resizeWithKeyboard } = useSplitPanePair(
  splitter,
  props.initialSize,
  () => ({
    label: props.label,
    primaryPaneId,
    enabled: props.split && props.resizable && !props.stacked,
    minSize: props.minSize,
    maxSize: props.maxSize,
    horizontal: horizontal.value,
  }),
);
</script>

<style scoped>
.jsonforms-vuetify-split-pane-pair {
  height: auto;
  min-inline-size: 0;
}
.jsonforms-vuetify-split-pane-pair :deep(> .splitpanes__pane) {
  min-inline-size: 0;
}
.jsonforms-vuetify-split-pane-pair :deep(> .splitpanes__splitter) {
  min-inline-size: 0.625rem;
  z-index: 1;
}
</style>
