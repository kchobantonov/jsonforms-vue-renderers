<template>
  <ControlWrapper
    v-bind="{ ...controlWrapper, errors: colorError || controlWrapper.errors }"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <InputAdornmentFrame
      family="antdv"
      :options="textEntry ? appliedOptions : undefined"
      :invalid="!!colorError || !!control.errors"
    >
      <div class="jsonforms-color-field">
        <SharedColorPicker
          :label="control.label"
          :id="textEntry ? undefined : `${control.id}-input`"
          :color="color"
          :format="format"
          :disabled="!editable"
          :clearable="clearable && !!textValue"
          :error="colorError"
          @change="changeColor"
          @clear="clear"
          @focus="handleFocus"
          @blur="handleBlur"
        />
        <Input
          v-if="textEntry"
          :id="`${control.id}-input`"
          class="jsonforms-color-text"
          :value="textValue"
          :disabled="!control.enabled"
          :readonly="control.readonly"
          :placeholder="placeholder"
          v-bind="antdvProps('Input')"
          :status="colorError || control.errors ? 'error' : undefined"
          :class="styles.control.input"
          :required="control.required"
          :allow-clear="clearable && editable"
          @update:value="changeText($event ?? '')"
          @focus="handleFocus"
          @blur="flushAndBlur"
        />
      </div>
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import {
  InputAdornmentFrame,
  SharedColorPicker,
  useColorInput,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  ControlWrapper,
  determineClearValue,
  useAntdvControl,
} from '@chobantonov/jsonforms-vue-antdv-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Input } from 'ant-design-vue';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  clearable,
  antdvProps,
  onChange,
  handleFocus,
  handleBlur,
} = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>));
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
function flushAndBlur() {
  flush();
  handleBlur();
}
</script>
