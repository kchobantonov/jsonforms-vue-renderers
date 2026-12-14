<template>
  <Select
    v-if="finite"
    v-bind="attributes"
    :options="items"
    :status="attributes['aria-invalid'] ? 'error' : undefined"
    :value="[]"
    style="width: 100%"
    @update:value="$emit('choose', $event)"
  />
  <Input
    v-else
    v-bind="attributes"
    :status="attributes['aria-invalid'] ? 'error' : undefined"
    :value="draft"
    @update:value="$emit('draft', $event)"
    @keydown="$emit('keydown', $event)"
  />
</template>

<script setup lang="ts">
import type { ChipEntryProps } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Input, Select } from 'ant-design-vue';
import { computed } from 'vue';

const props = defineProps<ChipEntryProps>();
defineEmits<{
  draft: [value: string];
  choose: [value: unknown];
  keydown: [event: KeyboardEvent];
}>();
const items = computed(() =>
  props.choices.map(({ id, label, disabled }) => ({
    value: id,
    label,
    disabled,
    'aria-disabled': disabled || undefined,
  })),
);
</script>
