<template>
  <component
    :is="buttons?.component ?? 'button'"
    v-bind="buttonProps"
    :aria-label="label"
    :data-fallback-kind="buttons ? undefined : kind"
  >
    <template v-if="text" #default>{{ label }}</template>
    <template v-else-if="buttons?.closeIcon" #default>
      <component :is="buttons.closeIcon" aria-hidden="true" />
    </template>
    <template v-else-if="!buttons" #default><span aria-hidden="true">×</span></template>
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { ArrayChoiceButtons } from './arrayChoiceButtons';

const props = defineProps<{
  kind: 'add' | 'compact' | 'feedback';
  label: string;
  buttons?: ArrayChoiceButtons;
}>();
const text = computed(() => props.kind !== 'compact');
const buttonProps = computed(() => props.buttons?.[props.kind] ?? { type: 'button' });
</script>

<style scoped>
button[data-fallback-kind='feedback'] {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 0.15em;
}
</style>
