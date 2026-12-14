<template>
  <span ref="anchor" class="tooltip-anchor">
    <Tooltip :title="label" :trigger="['hover', 'focus']" :get-popup-container="popupContainer">
      <slot />
    </Tooltip>
  </span>
</template>

<script setup lang="ts">
import { Tooltip } from 'ant-design-vue';
import { computed, useTemplateRef } from 'vue';

defineProps<{ label: string }>();

const anchor = useTemplateRef('anchor');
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
