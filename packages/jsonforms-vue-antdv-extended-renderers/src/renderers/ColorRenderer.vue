<template>
  <ControlWrapper
    v-bind="{ ...controlWrapper, errors: colorInput.error || controlWrapper.errors }"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <InputAdornmentFrame
      family="antdv"
      :options="colorInput.textEntry ? appliedOptions : undefined"
      :invalid="!!colorInput.error || !!control.errors"
    >
      <div class="jsonforms-color-field">
        <SharedColorPicker
          :label="control.label"
          :id="colorInput.textEntry ? undefined : `${control.id}-input`"
          v-bind="colorInput.picker"
          :clearable="clearable && !!colorInput.text"
          @change="colorInput.changeColor"
          @clear="colorInput.clear"
          @focus="handleFocus"
          @blur="handleBlur"
        />
        <Input
          v-if="colorInput.textEntry"
          :id="`${control.id}-input`"
          class="jsonforms-color-text"
          :value="colorInput.text"
          :disabled="colorInput.inputDisabled"
          :readonly="control.readonly"
          :placeholder="colorInput.placeholder"
          v-bind="antdvProps('Input')"
          :status="colorInput.error || control.errors ? 'error' : undefined"
          :class="styles.control.input"
          :required="control.required"
          :allow-clear="clearable && colorInput.editable"
          @update:value="colorInput.changeText($event ?? '')"
          @focus="handleFocus"
          @blur="flushAndBlur"
        />
      </div>
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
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
const colorInput = reactive(useColorInput(control, appliedOptions, onChange, clearValue));
function flushAndBlur() {
  colorInput.flush();
  handleBlur();
}
</script>
