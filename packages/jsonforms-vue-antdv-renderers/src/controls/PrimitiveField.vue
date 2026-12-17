<template>
  <PrimitivePresence
    v-bind="primitivePresenceProps(props, booleanClearValue, nullClearValue)"
    :block-arrow-keys="toggle"
    @change="$emit('change', $event)"
  >
    <template #default="{ checked, indeterminate, disabled, readonly, describe, change }">
      <component
        :is="toggle ? Switch : Checkbox"
        v-bind="inputProps"
        :aria-readonly="readonly || undefined"
        :aria-describedby="describe(inputProps?.['aria-describedby'])"
        :checked="checked"
        :indeterminate="toggle ? undefined : indeterminate"
        :disabled="disabled"
        :required="false"
        @update:checked="change"
      >
        <template v-if="label">{{ label }}</template>
      </component>
    </template>
  </PrimitivePresence>
</template>

<script setup lang="ts">
import {
  PrimitivePresence,
  primitivePresenceProps,
  type PrimitiveFieldProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { Checkbox, Switch } from 'ant-design-vue';
import { determineClearValue } from '../util';

const props = defineProps<PrimitiveFieldProps>();
defineEmits<{ change: [boolean | null | undefined] }>();
const booleanClearValue = determineClearValue(false);
const nullClearValue = determineClearValue(null);
</script>
