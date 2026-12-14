<template>
  <PrimitivePresence
    :path="path"
    :input-id="typeof inputProps?.id === 'string' ? inputProps.id : undefined"
    :value="value"
    :kind="kind"
    :disabled="disabled"
    :clearable="clearable"
    :clear-value="kind === 'null' ? nullClearValue : booleanClearValue"
    @change="$emit('change', $event)"
  >
    <template #default="{ checked, indeterminate, describe, change }">
      <component
        :is="toggle ? VSwitch : VCheckbox"
        v-bind="inputProps"
        :aria-describedby="describe(description)"
        :role="toggle ? 'switch' : undefined"
        :model-value="checked"
        :indeterminate="toggle ? undefined : indeterminate"
        :disabled="disabled"
        :label="label"
        @update:model-value="change"
      />
    </template>
  </PrimitivePresence>
</template>

<script setup lang="ts">
import { PrimitivePresence } from '@chobantonov/jsonforms-vue-extended-renderers';
import { VCheckbox, VSwitch } from 'vuetify/components';
import { determineClearValue } from '@jsonforms/vue-vuetify';
import { computed } from 'vue';

const props = defineProps<{
  value?: unknown;
  path: string;
  kind?: 'boolean' | 'null';
  disabled?: boolean;
  clearable?: boolean;
  toggle?: boolean;
  label?: string;
  inputProps?: Record<string, unknown>;
}>();
defineEmits<{ change: [boolean | null | undefined] }>();
const booleanClearValue = determineClearValue(false);
const nullClearValue = determineClearValue(null);
const description = computed(() => {
  const input = props.inputProps;
  const messages =
    typeof input?.id === 'string' && input.hideDetails !== true
      ? `${input.id}-messages`
      : undefined;
  return [input?.['aria-describedby'], messages]
    .filter((value) => typeof value === 'string')
    .join(' ');
});
</script>
