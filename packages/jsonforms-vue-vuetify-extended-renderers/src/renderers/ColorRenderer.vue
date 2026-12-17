<template>
  <ControlWrapper
    v-bind="{ ...controlWrapper, errors: colorInput.error || controlWrapper.errors }"
    :styles="styles"
    :applied-options="appliedOptions"
    :is-focused="isFocused"
  >
    <div v-if="colorInput.textEntry" class="jsonforms-color-field">
      <ColorPicker v-if="!inlinePicker" v-bind="pickerProps" v-on="pickerEvents" />
      <VTextField
        :id="`${control.id}-input`"
        :aria-label="accessibleLabel"
        :aria-labelledby="null"
        class="jsonforms-color-text"
        :model-value="colorInput.text"
        :disabled="colorInput.inputDisabled"
        :readonly="control.readonly"
        :placeholder="colorInput.placeholder"
        v-bind="mergeProps(vuetifyProps('v-text-field'), colorInput.textEvents)"
        :error-messages="colorInput.error || control.errors"
        :label="computedLabel"
        :hint="control.description"
        :persistent-hint="persistentHint()"
        :autofocus="colorInput.focusText"
        :class="styles.control.input"
        :required="control.required"
        :clearable="clearable && colorInput.editable"
        @update:model-value="colorInput.changeText($event ?? '')"
        @focus="handleFocus"
        @blur="flushAndBlur"
      >
        <template v-if="inlinePicker" #prepend-inner>
          <InputAdornmentGroup :entries="startAdornments" edge="start" />
          <ColorPicker v-bind="pickerProps" v-on="pickerEvents" />
        </template>
        <template v-if="endAdornments.length" #append-inner>
          <InputAdornmentGroup :entries="endAdornments" edge="end" />
        </template>
      </VTextField>
    </div>
    <template v-else>
      <VLabel v-if="!appliedOptions.hideLabel" :for="control.id + '-input'" :text="computedLabel" />
      <VInput
        :hint="control.description"
        :persistent-hint="persistentHint()"
        :focused="isFocused"
        :error-messages="pickerErrors"
      >
        <ColorPicker
          :id="control.id + '-input'"
          v-bind="pickerProps"
          v-on="pickerEvents"
          :feedback="pickerFeedback"
        />
      </VInput>
    </template>
  </ControlWrapper>
</template>

<script setup lang="ts">
import ColorPicker from '../components/ColorPicker.vue';
import { useVuetifyControl } from '../util/controlFeedback';
import { InputAdornmentGroup, useColorInput } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useInputAdornments, useTableCellLabel } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper, determineClearValue } from '@jsonforms/vue-vuetify';
import { VInput, VLabel, VTextField } from 'vuetify/components';
import { mergeProps, computed, reactive } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  controlWrapper,
  styles,
  isFocused,
  appliedOptions,
  computedLabel,
  clearable,
  onChange,
  handleFocus,
  handleBlur,
  persistentHint,
  vuetifyProps,
} = useVuetifyControl(useJsonFormsControl(props as RendererProps<ControlElement>));

const colorInput = reactive(useColorInput(control, appliedOptions, onChange, clearValue));
const tableCellLabel = useTableCellLabel();
const accessibleLabel = computed(
  () =>
    (props.uischema.options?.tableCell === true ? tableCellLabel() : undefined) ??
    control.value.label,
);
const { startAdornments, endAdornments } = useInputAdornments(() => appliedOptions.value);
const inlinePicker = computed(
  () =>
    colorInput.textEntry && (startAdornments.value.length > 0 || endAdornments.value.length > 0),
);
const pickerProps = computed(() => ({
  label: accessibleLabel.value,
  ...colorInput.picker,
  clearable: clearable.value && !!colorInput.text,
}));
const pickerErrors = computed(() => colorInput.error || control.value.errors);
const pickerFeedback = computed(
  () => pickerErrors.value || (persistentHint() ? control.value.description : undefined),
);
const pickerEvents = {
  change: colorInput.changeColor,
  clear: colorInput.clear,
  focus: handleFocus,
  blur: handleBlur,
};
function flushAndBlur() {
  colorInput.flush();
  handleBlur();
}
</script>
