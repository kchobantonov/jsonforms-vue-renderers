<template>
  <div v-if="hasContent" role="alert" data-slot="field-error" class="jsonforms-shadcn-field-error">
    <slot>{{ message }}</slot>
  </div>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue';

const props = defineProps<{
  errors?: Array<{ message?: string }>;
}>();
const slots = useSlots();
const messages = computed(() => props.errors?.map((error) => error.message).filter(Boolean) ?? []);
const message = computed(() => messages.value.join(', '));
const hasContent = computed(() => !!slots.default || messages.value.length > 0);
</script>
