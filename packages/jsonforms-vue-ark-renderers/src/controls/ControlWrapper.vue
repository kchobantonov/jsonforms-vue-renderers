<template>
  <div v-if="visible !== false" :class="styles?.control.root">
    <label
      v-if="!appliedOptions?.hideLabel"
      :class="styles?.control.label"
      :for="id ? id + '-input' : undefined"
      :data-required="required ? 'true' : undefined"
    >
      {{ computedLabel }}
    </label>
    <slot />
    <div v-if="errors" :class="styles?.control.error">{{ errors }}</div>
    <div v-else-if="persistentHint && description" :class="styles?.control.description">
      {{ description }}
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Styles } from '../styles';

defineProps<{
  id?: string;
  description?: string;
  errors?: string;
  label?: string;
  computedLabel?: string;
  visible?: boolean;
  required?: boolean;
  persistentHint?: boolean;
  styles?: Styles;
  appliedOptions?: Record<string, any>;
}>();
</script>
