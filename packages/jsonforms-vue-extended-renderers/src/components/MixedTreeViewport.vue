<template>
  <div
    class="jsonforms-mixed-tree-viewport"
    :data-mixed-pane="pane"
    role="region"
    :aria-label="label"
    tabindex="0"
  >
    <slot />
  </div>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed } from 'vue';

const props = defineProps<{ pane: 'tree' | 'detail' }>();
const t = useTranslator();
const label = computed(() =>
  props.pane === 'tree'
    ? t.value('mixed.treeLabel', 'Value structure')
    : t.value('mixed.detailLabel', 'Selected value'),
);
</script>

<style scoped>
.jsonforms-mixed-tree-viewport {
  min-block-size: 0;
  min-inline-size: 0;
  max-block-size: clamp(16rem, 65dvh, 44rem);
  overflow: auto;
  overscroll-behavior: contain;
}
.jsonforms-mixed-tree-viewport[data-mixed-pane='detail'] {
  container: jsonforms-mixed-detail / inline-size;
}
</style>
