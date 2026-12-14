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
        :is="toggle ? Switch : Checkbox"
        v-bind="inputProps"
        :aria-describedby="describe(inputProps?.['aria-describedby'])"
        :checked="checked"
        :indeterminate="toggle ? undefined : indeterminate"
        :disabled="disabled"
        @update:checked="change"
      >
        <template v-if="label">{{ label }}</template>
      </component>
    </template>
  </PrimitivePresence>
</template>

<script setup lang="ts">
import { PrimitivePresence } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Checkbox, Switch } from 'ant-design-vue';
import { determineClearValue } from '../util';

defineProps<{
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
</script>
