<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="appliedOptions"
    :is-focused="isFocused"
  >
    <ClearableField
      ref="expression"
      :class="styles.control.input"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? '0 0/15 * * * *'"
      :label="computedLabel"
      :hint="control.description"
      :persistent-hint="persistentHint()"
      :required="control.required"
      v-bind="inputProps"
      :error-messages="errors"
      :adornments="appliedOptions"
      clearable
      :can-clear="canClear"
      :clear-label="clearLabel"
      :clear-action="clear"
      :model-value="text"
      @update:model-value="
        (value) => (typeof value === 'string' || value === null) && change(value)
      "
      @focus="handleFocus"
      @blur="blur"
    >
      <template #prepend-inner>
        <SchedulePickerMenu
          :open="open"
          :disabled="!editable"
          :label="pickerLabel"
          :capture-focus="false"
          @update:open="toggle"
        >
          <CronPicker :editor="editor" :widgets="pickerWidgets">
            <template #period="period">
              <VSelect
                :id="period.id"
                :aria-labelledby="period.labelId"
                :model-value="period.value"
                :items="period.options"
                :placeholder="period.placeholder"
                :disabled="period.disabled"
                item-title="label"
                density="compact"
                persistent-placeholder
                hide-details
                @update:model-value="period.change"
              />
            </template>
            <template #choices="row">
              <ClearableField
                :id="row.id"
                :editor="VAutocomplete"
                :aria-labelledby="row.labelId"
                :model-value="row.selected"
                :items="row.choices"
                :placeholder="row.every"
                :disabled="row.disabled"
                item-title="label"
                density="compact"
                persistent-placeholder
                hide-details
                multiple
                clearable
                :can-clear="row.canReset"
                :clear-label="row.resetLabel"
                :clear-action="row.reset"
                clear-on-select
                @update:model-value="row.change"
              />
            </template>
          </CronPicker>
        </SchedulePickerMenu>
      </template>
    </ClearableField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { useVuetifyControl } from '../util/controlFeedback';
import { CronPicker, useCronField } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper } from '@jsonforms/vue-vuetify';
import { VAutocomplete, VBtn, VSelect } from 'vuetify/components';
import ClearableField from '../components/ClearableField.vue';
import SchedulePickerMenu from '../components/SchedulePickerMenu.vue';

const props = defineProps(rendererProps<ControlElement>());
const pickerWidgets = {
  input: {
    component: ClearableField,
    props: { density: 'compact', hideDetails: true },
    errorProps: { error: true },
    inlineClear: true,
  },
  button: VBtn,
  cancelProps: { type: 'button', variant: 'text', size: 'small' },
  confirmProps: { type: 'button', color: 'primary', size: 'small' },
};
const binding = useJsonFormsControl(props as RendererProps<ControlElement>);
const {
  control,
  controlWrapper,
  styles,
  isFocused,
  appliedOptions,
  vuetifyProps,
  computedLabel,
  persistentHint,
  handleFocus,
  handleBlur,
} = useVuetifyControl(binding);
const { editor, inputProps, errors, blur } = useCronField(
  control,
  appliedOptions,
  binding.handleChange,
  () => vuetifyProps('v-text-field'),
  handleBlur,
);
const { canClear, clearLabel, clear, text, open, toggle, editable, pickerLabel, change } = editor;
</script>
