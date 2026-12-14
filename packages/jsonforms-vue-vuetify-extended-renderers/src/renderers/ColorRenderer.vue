<template>
  <ControlWrapper
    v-bind="{ ...controlWrapper, errors: colorError || controlWrapper.errors }"
    :styles="styles"
    :applied-options="appliedOptions"
    :is-focused="isFocused"
  >
    <div class="jsonforms-color-field">
      <span v-if="!textEntry">{{ computedLabel }}</span>
      <SharedColorPicker
        v-if="!inlinePicker"
        v-bind="pickerProps"
        v-on="pickerEvents"
        :id="textEntry ? undefined : `${control.id}-input`"
      />
      <VTextField
        v-if="textEntry"
        :id="`${control.id}-input`"
        class="jsonforms-color-text"
        :model-value="textValue"
        :disabled="!control.enabled"
        :readonly="control.readonly"
        :placeholder="placeholder"
        v-bind="vuetifyProps('v-text-field')"
        :error-messages="colorError || control.errors"
        :label="computedLabel"
        :hint="control.description"
        :persistent-hint="persistentHint()"
        :autofocus="appliedOptions.focus"
        :class="styles.control.input"
        :required="control.required"
        :clearable="clearable && editable"
        @update:model-value="changeText($event ?? '')"
        @focus="handleFocus"
        @blur="flushAndBlur"
      >
        <template v-if="inlinePicker" #prepend-inner>
          <InputAdornmentGroup :entries="startAdornments" edge="start" />
          <SharedColorPicker v-bind="pickerProps" v-on="pickerEvents" />
        </template>
        <template v-if="endAdornments.length" #append-inner>
          <InputAdornmentGroup :entries="endAdornments" edge="end" />
        </template>
      </VTextField>
    </div>
    <p v-if="!textEntry && colorError" role="alert">{{ colorError }}</p>
  </ControlWrapper>
</template>

<script setup lang="ts">
import {
  InputAdornmentGroup,
  SharedColorPicker,
  useColorInput,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { normalizeInputAdornments } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper, determineClearValue, useVuetifyControl } from '@jsonforms/vue-vuetify';
import { VTextField } from 'vuetify/components';
import { computed } from 'vue';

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

const {
  changeColor,
  changeText,
  clear,
  color,
  editable,
  error: colorError,
  flush,
  format,
  placeholder,
  text: textValue,
  textEntry,
} = useColorInput(control, appliedOptions, onChange, clearValue);
const startAdornments = computed(() =>
  normalizeInputAdornments(appliedOptions.value.startAdornment),
);
const endAdornments = computed(() => normalizeInputAdornments(appliedOptions.value.endAdornment));
const inlinePicker = computed(
  () => textEntry.value && (startAdornments.value.length > 0 || endAdornments.value.length > 0),
);
const pickerProps = computed(() => ({
  label: control.value.label,
  color: color.value,
  format: format.value,
  disabled: !editable.value,
  clearable: clearable.value && !!textValue.value,
  error: colorError.value,
}));
const pickerEvents = { change: changeColor, clear, focus: handleFocus, blur: handleBlur };
function flushAndBlur() {
  flush();
  handleBlur();
}
</script>
