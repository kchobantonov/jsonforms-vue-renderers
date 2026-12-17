<template>
  <ControlWrapper
    v-bind="{ ...controlWrapper, errors }"
    :feedback-id="feedbackId"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <InputAdornmentFrame
      family="antdv"
      :options="colorInput.textEntry ? appliedOptions : undefined"
      :invalid="!!colorInput.error || !!control.errors"
    >
      <div class="jsonforms-color-field">
        <ColorPicker v-bind="pickerProps" v-on="pickerEvents" />
        <Input
          v-if="colorInput.textEntry"
          :id="`${control.id}-input`"
          class="jsonforms-color-text"
          :value="colorInput.text"
          :disabled="colorInput.inputDisabled"
          :readonly="control.readonly"
          :placeholder="colorInput.placeholder"
          :autofocus="colorInput.focusText"
          v-bind="mergeProps(antdvProps('Input'), colorInput.textEvents)"
          :status="errors ? 'error' : undefined"
          :aria-invalid="!!errors"
          :aria-describedby="feedbackId"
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
import { mergeProps } from 'vue';
import ColorPicker from '../components/ColorPicker.vue';
import {
  InputAdornmentFrame,
  useColorControl,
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
const binding = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const { control, controlWrapper, styles, appliedOptions, clearable, antdvProps, handleFocus } =
  binding;
const { colorInput, errors, feedbackId, pickerProps, pickerEvents, flushAndBlur } = useColorControl(
  binding,
  clearValue,
);
</script>
