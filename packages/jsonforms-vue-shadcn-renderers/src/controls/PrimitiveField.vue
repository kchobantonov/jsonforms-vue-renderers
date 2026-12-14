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
        :model-value="!toggle && indeterminate ? 'indeterminate' : checked"
        :class="toggle ? 'jsonforms-shadcn-switch' : 'jsonforms-shadcn-checkbox'"
        :disabled="disabled"
        @update:model-value="change"
      />
      <span v-if="label">{{ label }}</span>
    </template>
  </PrimitivePresence>
</template>

<script setup lang="ts">
import { PrimitivePresence } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Checkbox } from '@jsonforms-vue-shadcn-ui/checkbox';
import { Switch } from '@jsonforms-vue-shadcn-ui/switch';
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
