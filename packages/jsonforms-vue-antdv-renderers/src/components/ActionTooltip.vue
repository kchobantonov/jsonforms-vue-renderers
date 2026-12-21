<template>
  <span ref="anchor" class="tooltip-anchor">
    <Tooltip
      :trigger="['hover', 'focus']"
      :overlay-style="{ pointerEvents: 'none' }"
      :get-popup-container="popupContainer"
    >
      <template #title><span style="white-space: pre-line">{{ label }}</span></template>
      <slot />
    </Tooltip>
  </span>
</template>

<script setup lang="ts">
import { Tooltip } from 'ant-design-vue';
import { computed, ref } from 'vue';

defineProps<{ label: string }>();

const anchor = ref<HTMLSpanElement | null>(null);
const popupContainer = computed(() => {
  const modal = anchor.value?.closest('dialog');
  return modal ? () => modal : undefined;
});
</script>

<style scoped>
.tooltip-anchor {
  display: inline-flex;
}
</style>
