<template>
  <slot />
  <VTooltip
    attach
    location-strategy="static"
    transition="fade-transition"
    :model-value="open"
    :text="text"
    :open-on-hover="false"
    :open-on-focus="false"
    :style="{ inset: '0' }"
    :content-props="{ style: placement }"
  />
</template>

<script setup lang="ts">
import { VTooltip } from 'vuetify/components';
import { computed } from 'vue';

const props = defineProps<{ text: string; open: boolean; align: 'start' | 'end' }>();

// The modal is in the browser top layer. Vuetify's connected strategy still
// measures the scrolling demo shell behind it, so use the dialog footer as the boundary.
const placement = computed(() => ({
  insetBlockEnd: 'calc(100% + 4px)',
  insetInlineStart: props.align === 'start' ? '1rem' : undefined,
  insetInlineEnd: props.align === 'end' ? '1rem' : undefined,
  maxInlineSize: 'calc(100% - 2rem)',
}));
</script>
