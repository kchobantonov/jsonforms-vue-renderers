<template>
  <div class="jsonforms-recursive-object" data-recursive-object-placeholder>
    <p v-if="label">{{ label }}</p>
    <p v-if="description" :id="id + '-description'">{{ description }}</p>
    <component
      v-if="!cycle"
      :is="button?.component ?? 'button'"
      v-bind="button?.props ?? { type: 'button' }"
      :class="{ 'recursive-native-button': !button }"
      :disabled="disabled"
      :aria-describedby="describedBy"
      @click="emit('create')"
    >
      {{ translate('object.create', 'Create object') }}
    </component>
    <p v-else>{{ translate('object.referenceCycle', 'This object references itself here.') }}</p>
    <p v-if="errors" :id="id + '-error'" role="alert">{{ errors }}</p>
  </div>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed, useId } from 'vue';
import type { RecursiveObjectButton } from '../util/recursiveObject';

const props = defineProps<{
  label: string;
  description?: string;
  errors?: string;
  cycle: boolean;
  disabled: boolean;
  button?: RecursiveObjectButton;
}>();
const emit = defineEmits<{ create: [] }>();
const translate = useTranslator();
const id = useId();
const describedBy = computed(
  () =>
    [props.description && id + '-description', props.errors && id + '-error']
      .filter(Boolean)
      .join(' ') || undefined,
);
</script>

<style scoped>
.jsonforms-recursive-object {
  display: grid;
  justify-items: start;
  gap: 0.25rem;
  margin-block: 0.5rem;
}
.recursive-native-button {
  border: 1px solid currentColor;
  border-radius: var(--jsonforms-control-radius, 0.25rem);
  background: transparent;
  color: inherit;
  font: inherit;
  padding: 0.25rem 0.5rem;
}
.recursive-native-button:disabled {
  opacity: 0.6;
}
</style>
