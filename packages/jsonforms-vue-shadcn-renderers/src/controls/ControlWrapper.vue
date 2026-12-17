<template>
  <Field
    v-if="visible !== false"
    :id="id"
    :class="styles?.control.root"
    :data-invalid="hasErrors || undefined"
  >
    <FieldLabel
      v-if="!appliedOptions?.hideLabel"
      :class="styles?.control.label"
      :for="id ? id + '-input' : undefined"
    >
      {{ displayLabel }}
      <span v-if="showRequiredMarker" data-required-marker aria-hidden="true">*</span>
    </FieldLabel>
    <slot />
    <FieldError v-if="hasErrors" :id="errorMessageId" :class="styles?.control.error">{{
      errors
    }}</FieldError>
    <FieldDescription
      v-else-if="persistentHint && description"
      :id="feedbackId"
      :class="styles?.control.description"
    >
      {{ description }}
    </FieldDescription>
  </Field>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Field, FieldDescription, FieldError, FieldLabel } from '@jsonforms-vue-shadcn-ui/field';
import type { Styles } from '../styles';

const props = defineProps<{
  id?: string;
  description?: string;
  errors?: string;
  feedbackId?: string;
  label?: string;
  computedLabel?: string;
  visible?: boolean;
  required?: boolean;
  persistentHint?: boolean;
  styles?: Styles;
  appliedOptions?: Record<string, any>;
}>();

const displayLabel = computed(() => props.label ?? props.computedLabel?.replace(/ \*$/, '') ?? '');
const hasErrors = computed(() => !!props.errors?.trim());
const errorMessageId = computed(
  () => props.feedbackId ?? (props.id ? `${props.id}-error` : undefined),
);
const showRequiredMarker = computed(
  () => !!props.required && !props.appliedOptions?.hideRequiredAsterisk,
);
</script>
