<template>
  <PrimitivePresence
    v-bind="primitivePresenceProps(props, booleanClearValue, nullClearValue)"
    @change="$emit('change', $event)"
  >
    <template #default="{ checked, indeterminate, disabled, readonly, describe, change }">
      <component
        :is="toggle ? Switch : Checkbox"
        v-bind="inputProps"
        :aria-readonly="readonly || undefined"
        :aria-describedby="describe(inputProps?.['aria-describedby'])"
        :model-value="!toggle && indeterminate ? 'indeterminate' : checked"
        :class="toggle ? 'jsonforms-shadcn-switch' : 'jsonforms-shadcn-checkbox'"
        :disabled="disabled"
        :required="false"
        :as="inputProps?.['aria-required'] === true ? RequiredBooleanButton : inputProps?.as"
        @update:model-value="change"
      />
      <FieldLabel v-if="label" :for="inputId">{{ label }}</FieldLabel>
    </template>
  </PrimitivePresence>
</template>

<script setup lang="ts">
import {
  PrimitivePresence,
  primitivePresenceProps,
  type PrimitiveFieldProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { Checkbox } from '@jsonforms-vue-shadcn-ui/checkbox';
import { FieldLabel } from '@jsonforms-vue-shadcn-ui/field';
import { Switch } from '@jsonforms-vue-shadcn-ui/switch';
import { computed, h, type FunctionalComponent } from 'vue';
import { determineClearValue } from '../util';

const props = defineProps<PrimitiveFieldProps>();
const inputId = computed(() =>
  typeof props.inputProps?.id === 'string' ? props.inputProps.id : undefined,
);
defineEmits<{ change: [boolean | null | undefined] }>();
const booleanClearValue = determineClearValue(false);
const nullClearValue = determineClearValue(null);

// Reka uses its required prop for both aria-required and native constraint validation.
const RequiredBooleanButton: FunctionalComponent = (_, { attrs }) =>
  h('button', { ...attrs, type: 'button', 'aria-required': 'true' });
RequiredBooleanButton.inheritAttrs = false;
</script>
