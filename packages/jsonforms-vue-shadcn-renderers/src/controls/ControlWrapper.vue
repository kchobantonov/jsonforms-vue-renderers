<template>
  <div v-if="visible !== false" :class="styles?.control.root">
    <Label
      v-if="!appliedOptions?.hideLabel"
      :class="styles?.control.label"
      :for="id ? id + '-input' : undefined"
      :data-required="showRequiredMarker ? 'true' : undefined"
    >
      {{ displayLabel }}
    </Label>
    <slot />
    <div v-if="errors" :class="styles?.control.error">{{ errors }}</div>
    <div v-else-if="persistentHint && description" :class="styles?.control.description">
      {{ description }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Label } from '../components/ui/label';
import type { Styles } from '../styles';

const props = defineProps<{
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

const displayLabel = computed(() => props.label ?? props.computedLabel?.replace(/ \*$/, '') ?? '');
const showRequiredMarker = computed(
  () => !!props.required && !props.appliedOptions?.hideRequiredAsterisk,
);
</script>
