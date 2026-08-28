<template>
  <button data-slot="button" class="jsonforms-shadcn-button" :class="classes">
    <slot />
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive';
    size?: 'default' | 'sm' | 'icon' | 'icon-xs';
  }>(),
  { variant: 'default', size: 'default' },
);

const classes = computed(() => ({
  'jsonforms-shadcn-button-primary': props.variant === 'default',
  'jsonforms-shadcn-button-outline': props.variant === 'outline',
  'jsonforms-shadcn-button-secondary': props.variant === 'secondary',
  'jsonforms-shadcn-button-ghost': props.variant === 'ghost',
  'jsonforms-shadcn-button-danger': props.variant === 'destructive',
  'jsonforms-shadcn-button-sm': props.size === 'sm',
  'jsonforms-shadcn-button-icon': props.size === 'icon' || props.size === 'icon-xs',
  'jsonforms-shadcn-button-icon-xs': props.size === 'icon-xs',
}));
</script>
