<template>
  <input
    v-bind="$attrs"
    data-slot="input"
    class="jsonforms-shadcn-input"
    :value="resolvedValue"
    @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
  />
</template>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';

defineOptions({ inheritAttrs: false });
const props = defineProps<{ modelValue?: string | number }>();
defineEmits<{ 'update:modelValue': [value: string] }>();
const attrs = useAttrs();
const resolvedValue = computed(
  () => props.modelValue ?? (attrs.value as string | number | undefined),
);
</script>
