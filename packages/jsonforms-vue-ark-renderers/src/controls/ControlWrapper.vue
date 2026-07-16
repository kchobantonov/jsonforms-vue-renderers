<template>
  <FieldRoot
    v-if="visible !== false"
    :id="id"
    :ids="{ control: id ? id + '-input' : undefined }"
    :invalid="!!errors"
    :required="!!required"
    :class="styles?.control.root"
  >
    <FieldLabel v-if="!appliedOptions?.hideLabel" :class="styles?.control.label">
      {{ displayLabel }}
      <FieldRequiredIndicator v-if="showRequiredMarker" class="jsonforms-ark-required-indicator">
        *
      </FieldRequiredIndicator>
    </FieldLabel>
    <slot />
    <FieldErrorText v-if="errors" :class="styles?.control.error">{{ errors }}</FieldErrorText>
    <FieldHelperText v-else-if="persistentHint && description" :class="styles?.control.description">
      {{ description }}
    </FieldHelperText>
  </FieldRoot>
</template>

<script setup lang="ts">
import {
  FieldErrorText,
  FieldHelperText,
  FieldLabel,
  FieldRequiredIndicator,
  FieldRoot,
} from '@ark-ui/vue/field';
import { computed } from 'vue';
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
