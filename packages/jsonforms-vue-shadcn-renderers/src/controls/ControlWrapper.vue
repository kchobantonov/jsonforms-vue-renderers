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
      :data-required="showRequiredMarker ? 'true' : undefined"
    >
      {{ displayLabel }}
    </FieldLabel>
    <slot />
    <FieldError
      v-if="hasErrors"
      :id="id ? id + '-error' : undefined"
      :class="styles?.control.error"
      >{{ errors }}</FieldError
    >
    <FieldDescription
      v-else-if="persistentHint && description"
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
const showRequiredMarker = computed(
  () => !!props.required && !props.appliedOptions?.hideRequiredAsterisk,
);
</script>
