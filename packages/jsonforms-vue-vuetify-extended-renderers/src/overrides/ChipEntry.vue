<template>
  <VSelect
    v-if="finite"
    v-bind="attributes"
    :items="items"
    :model-value="null"
    :error="attributes['aria-invalid']"
    item-title="label"
    item-value="id"
    hide-details
    @update:model-value="$emit('choose', $event)"
  />
  <VTextField
    v-else
    v-bind="attributes"
    :model-value="draft"
    :error="attributes['aria-invalid']"
    hide-details
    @update:model-value="$emit('draft', $event ?? '')"
    @keydown="$emit('keydown', $event)"
  />
</template>

<script setup lang="ts">
import type { ChipEntryProps } from '@chobantonov/jsonforms-vue-extended-renderers';
import { computed } from 'vue';
import { VSelect, VTextField } from 'vuetify/components';

const props = defineProps<ChipEntryProps>();
defineEmits<{
  draft: [value: string];
  choose: [value: unknown];
  keydown: [event: KeyboardEvent];
}>();
const items = computed(() =>
  props.choices.map(({ disabled, ...choice }) => ({
    ...choice,
    props: { disabled, 'aria-disabled': disabled || undefined },
  })),
);
</script>
