<template>
  <span class="jsonforms-detail-footer-action" :data-detail-action="kind">
    <component
      :is="button"
      v-bind="buttonProps"
      :class="{ 'jsonforms-detail-button': !nativeProps }"
      :data-destructive="kind === 'remove' ? '' : undefined"
      :data-primary="kind === 'apply' ? '' : undefined"
      :aria-description="hint"
      :disabled="disabled"
      @click="emit('activate')"
    >
      {{ label }}
    </component>
    <span class="jsonforms-detail-tooltip" aria-hidden="true">{{ hint }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { RowDetailButtons } from './rowDetailButtons';

const props = defineProps<{
  kind: 'clear' | 'remove' | 'cancel' | 'apply';
  label: string;
  hint: string;
  disabled?: boolean;
  buttons?: RowDetailButtons;
}>();
const emit = defineEmits<{ activate: [] }>();
const nativeProps = computed(() => props.buttons?.[props.kind === 'clear' ? 'cancel' : props.kind]);
const button = computed(() => (nativeProps.value ? props.buttons?.component : 'button'));
const buttonProps = computed(() => nativeProps.value ?? { type: 'button' });
</script>
