<template>
  <component
    :is="wrapper"
    v-bind="wrapperProps"
    :errors="errors"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <ClearableField
      :id="`${control.id}-input`"
      :class="controlBinding?.styles.control.input"
      :list="suggestionsId"
      :aria-invalid="!!errors"
      :disabled="!control.enabled"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? 'P1Y2M3DT4H5M6S'"
      :error-messages="errors"
      v-bind="{ ...presentation, ...vuetifyProps('v-text-field') }"
      clearable
      :can-clear="canClear"
      :clear-label="clearLabel"
      :clear-action="clear"
      :adornments="appliedOptions"
      :model-value="text"
      @update:model-value="
        (value) => (typeof value === 'string' || value === null) && change(value)
      "
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <template #prepend-inner>
        <VMenu
          :model-value="open"
          :close-on-content-click="false"
          location="bottom start"
          @update:model-value="toggle"
        >
          <template #activator="{ props: menuProps }">
            <VBtn
              v-bind="menuProps"
              type="button"
              size="x-small"
              variant="text"
              icon="mdi-clock-outline"
              :disabled="!editable"
              :aria-label="pickerLabel"
            />
          </template>
          <VCard class="duration-vuetify-surface">
            <DurationPicker :editor="editor" :widgets="pickerWidgets">
              <template #mode="mode">
                <VSelect
                  :id="mode.id"
                  :aria-labelledby="mode.labelId"
                  :model-value="mode.value"
                  :items="mode.options"
                  item-title="label"
                  density="compact"
                  hide-details
                  @update:model-value="mode.change"
                />
              </template>
            </DurationPicker>
          </VCard>
        </VMenu>
      </template>
    </ClearableField>
    <datalist :id="suggestionsId">
      <option v-for="suggestion in suggestions" :key="suggestion" :value="suggestion" />
    </datalist>
  </component>
</template>

<script setup lang="ts">
import { DurationPicker, useDurationInput } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useControlAppliedOptions } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsCell,
  useJsonFormsControl,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, useId } from 'vue';
import { ControlWrapper, determineClearValue, useVuetifyControl } from '@jsonforms/vue-vuetify';
import { VBtn, VCard, VMenu, VSelect, VTextField } from 'vuetify/components';
import ClearableField from '../components/ClearableField.vue';
import CellContent from '../cells/CellContent.vue';
import { useVuetifyExtendedCell } from '../cells/common';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const renderer = props as RendererProps<ControlElement>;
const controlBinding = props.asCell ? undefined : useVuetifyControl(useJsonFormsControl(renderer));
const cellBinding = props.asCell ? useVuetifyExtendedCell(useJsonFormsCell(renderer)) : undefined;
const binding = (cellBinding ?? controlBinding)!;
const control = (cellBinding?.cell ?? controlBinding?.control)!;
const appliedOptions = useControlAppliedOptions({ control });
const compact = computed(
  () => props.asCell || (props.uischema.label === false && props.uischema.options?.table === true),
);
const wrapper = computed(() => (compact.value ? CellContent : ControlWrapper));
const wrapperProps = computed(() =>
  controlBinding && !compact.value
    ? {
        ...controlBinding.controlWrapper.value,
        styles: controlBinding.styles,
        appliedOptions: appliedOptions.value,
        isFocused: controlBinding.isFocused.value,
      }
    : {},
);
const { handleFocus, handleBlur, vuetifyProps } = binding;
const editor = useDurationInput(
  control,
  appliedOptions,
  (value) => binding.handleChange(control.value.path, value),
  determineClearValue(''),
);
const {
  canClear,
  change,
  clear,
  clearLabel,
  editable,
  error,
  open,
  pickerLabel,
  suggestions,
  text,
  toggle,
} = editor;
const errors = computed(() => error.value || control.value.errors);
const suggestionsId = useId();
const pickerWidgets = {
  input: VTextField,
  inputProps: { density: 'compact', hideDetails: true },
  button: VBtn,
  cancelProps: { variant: 'text', size: 'small' },
  confirmProps: { color: 'primary', size: 'small' },
};

const presentation = computed(() => ({
  label: compact.value ? undefined : controlBinding?.computedLabel.value,
  hint: compact.value ? undefined : controlBinding?.controlWrapper.value.description,
  persistentHint: !compact.value && controlBinding?.persistentHint(),
  required: controlBinding?.controlWrapper.value.required,
  density: compact.value ? ('compact' as const) : undefined,
  hideDetails: compact.value || undefined,
}));
</script>

<style scoped>
.duration-vuetify-surface {
  --jsonforms-duration-color: rgb(var(--v-theme-on-surface));
  --jsonforms-duration-surface: rgb(var(--v-theme-surface));
  --jsonforms-duration-error: rgb(var(--v-theme-error));
}
</style>
