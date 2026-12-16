<template>
  <component
    :is="wrapper"
    v-bind="wrapperProps"
    :errors="errors"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <ClearableField
      ref="expression"
      :class="controlBinding?.styles.control.input"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? 'P1Y2M3DT4H5M6S'"
      :error-messages="errors"
      v-bind="{
        ...presentation,
        required: controlBinding?.controlWrapper.value.required,
        ...inputProps,
      }"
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
        <SchedulePickerMenu
          :open="open"
          :disabled="!editable"
          :label="pickerLabel"
          @update:open="toggle"
        >
          <DurationPicker :editor="editor" :widgets="pickerWidgets">
            <template #select="mode">
              <VSelect
                :id="mode.id"
                :aria-labelledby="mode.labelId"
                :model-value="mode.value"
                :items="mode.options"
                :placeholder="mode.placeholder"
                item-title="label"
                density="compact"
                persistent-placeholder
                hide-details
                @update:model-value="mode.change"
              />
            </template>
          </DurationPicker>
        </SchedulePickerMenu>
      </template>
    </ClearableField>
    <datalist :id="suggestionsId">
      <option v-for="suggestion in suggestions" :key="suggestion" :value="suggestion" />
    </datalist>
  </component>
</template>

<script setup lang="ts">
import { useVuetifyControl, useVuetifyFieldPresentation } from '../util/controlFeedback';
import { DurationPicker, useDurationField } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useControlAppliedOptions,
  useControlOrCell,
  useControlOrCellWrapper,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { ControlWrapper, determineClearValue } from '@jsonforms/vue-vuetify';
import { VBtn, VSelect, VTextField } from 'vuetify/components';
import ClearableField from '../components/ClearableField.vue';
import SchedulePickerMenu from '../components/SchedulePickerMenu.vue';
import CellContent from '../cells/CellContent.vue';
import { useVuetifyExtendedCell } from '../cells/common';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const { binding, controlBinding, control } = useControlOrCell(
  props,
  useVuetifyControl,
  useVuetifyExtendedCell,
);
const appliedOptions = useControlAppliedOptions({ control });
const { compact, wrapper, wrapperProps } = useControlOrCellWrapper(
  props,
  { control: ControlWrapper, cell: CellContent, compactTable: true },
  controlBinding,
  appliedOptions,
);
const { handleFocus, handleBlur, vuetifyProps } = binding;
const { editor, inputProps, errors, suggestionsId } = useDurationField(
  control,
  appliedOptions,
  binding.handleChange,
  determineClearValue(''),
  () => vuetifyProps('v-text-field'),
);
const {
  canClear,
  change,
  clear,
  clearLabel,
  editable,
  open,
  pickerLabel,
  suggestions,
  text,
  toggle,
} = editor;
const pickerWidgets = {
  input: VTextField,
  inputProps: { density: 'compact', hideDetails: true },
  button: VBtn,
  cancelProps: { variant: 'text', size: 'small' },
  confirmProps: { color: 'primary', size: 'small' },
  removeProps: { variant: 'text', size: 'small', icon: false, minWidth: 0 },
};

const presentation = useVuetifyFieldPresentation(compact, controlBinding);
</script>
