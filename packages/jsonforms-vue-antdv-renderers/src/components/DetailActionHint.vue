<template>
  <Tooltip
    :open="open"
    :placement="placement"
    :trigger="[]"
    :title="text"
    :get-popup-container="popupContainer"
    :overlay-style="{ pointerEvents: 'none' }"
  >
    <span ref="anchor"><slot /></span>
  </Tooltip>
</template>

<script setup lang="ts">
import { Tooltip } from 'ant-design-vue';
import { computed, useTemplateRef } from 'vue';

const props = defineProps<{ text: string; open: boolean; align: 'start' | 'end' }>();
const anchor = useTemplateRef<HTMLElement>('anchor');
const placement = computed(() => {
  const rtl = props.open && anchor.value && getComputedStyle(anchor.value).direction === 'rtl';
  return (props.align === 'end') !== !!rtl ? 'topRight' : 'topLeft';
});

function popupContainer(trigger: HTMLElement) {
  return trigger.closest('dialog') ?? trigger;
}
</script>
