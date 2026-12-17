<template>
  <component :is="wrapper" v-bind="wrapperProps">
    <PrimitiveField
      :kind="kind"
      v-bind="primitiveFieldState(control)"
      :clearable="clearable"
      :toggle="toggle"
      :label="label"
      :input-props="inputProps"
      @change="onChange"
    />
  </component>
</template>

<script setup lang="ts">
import { useVuetifyControl } from '../util/controlFeedback';
import {
  primitiveFieldState,
  useTableCellLabel,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper } from '@jsonforms/vue-vuetify';
import { computed, type PropType } from 'vue';
import CellContent from '../cells/CellContent.vue';
import PrimitiveField from '../components/PrimitiveField.vue';

const props = defineProps({
  ...rendererProps<ControlElement>(),
  kind: { type: String as PropType<'boolean' | 'null'>, default: 'boolean' },
});
const {
  control,
  appliedOptions,
  vuetifyProps,
  computedLabel,
  controlWrapper,
  clearable,
  isFocused,
  styles,
  persistentHint,
  handleFocus,
  handleBlur,
  onChange,
} = useVuetifyControl(useJsonFormsControl(props as RendererProps<ControlElement>));

const inTable = computed(
  () => props.uischema.label === false && props.uischema.options?.table === true,
);
const tableCellLabel = useTableCellLabel();
const wrapper = computed(() => (inTable.value ? CellContent : ControlWrapper));
const wrapperProps = computed(() =>
  inTable.value
    ? { errors: control.value.errors }
    : {
        ...controlWrapper.value,
        styles,
        appliedOptions: appliedOptions.value,
        isFocused: isFocused.value,
      },
);
const presentation = computed(() =>
  inTable.value || appliedOptions.value.hideControlFeedback
    ? { ...(inTable.value && { density: 'compact' }), hideDetails: true }
    : {
        hint: control.value.description,
        persistentHint: persistentHint(),
        errorMessages: control.value.errors,
      },
);
const toggle = computed(() => props.kind === 'boolean' && appliedOptions.value.toggle === true);
const hideCheckboxLabel = computed(
  () => props.kind === 'boolean' && !toggle.value && appliedOptions.value.hideCheckboxLabel,
);
const label = computed(() =>
  inTable.value || appliedOptions.value.hideLabel || hideCheckboxLabel.value
    ? undefined
    : computedLabel.value,
);
const inputProps = computed(() => ({
  ...vuetifyProps(toggle.value ? 'v-switch' : 'v-checkbox'),
  id: control.value.id + '-input',
  class: styles.control.input,
  'aria-label': (inTable.value ? tableCellLabel() : undefined) ?? control.value.label,
  'aria-required': control.value.required || undefined,
  'aria-invalid': !!control.value.errors || undefined,
  ...presentation.value,
  autofocus: appliedOptions.value.focus,
  onFocus: handleFocus,
  onBlur: handleBlur,
}));
</script>
