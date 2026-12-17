<template>
  <textarea
    v-bind="$attrs"
    data-slot="textarea"
    class="jsonforms-shadcn-textarea"
    :value="resolvedValue()"
    @input="$emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
  />
</template>

<script setup lang="ts">
import { useTextValue } from '../useTextValue';

defineOptions({ inheritAttrs: false });
const props = defineProps<{ modelValue?: string | number }>();
defineEmits<{ 'update:modelValue': [value: string] }>();
const resolvedValue = useTextValue(props);
</script>
