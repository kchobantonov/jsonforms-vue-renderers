<template>
  <Select
    v-if="finite"
    model-value=""
    :disabled="attributes.disabled"
    @update:model-value="$emit('choose', $event)"
  >
    <SelectTrigger v-bind="attributes" class="jsonforms-shadcn-select-trigger">
      <SelectValue :placeholder="attributes.placeholder" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem
        v-for="choice in choices"
        :key="choice.id"
        :value="choice.id"
        :disabled="choice.disabled"
      >
        {{ choice.label }}
      </SelectItem>
    </SelectContent>
  </Select>
  <Input
    v-else
    v-bind="attributes"
    :model-value="draft"
    @update:model-value="$emit('draft', $event)"
    @keydown="$emit('keydown', $event)"
  />
</template>

<script setup lang="ts">
import type { ChipEntryProps } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@jsonforms-vue-shadcn-ui/select';

defineProps<ChipEntryProps>();
defineEmits<{
  draft: [value: string];
  choose: [value: unknown];
  keydown: [event: KeyboardEvent];
}>();
</script>
