<template>
  <ControlWrapper
    v-bind="{ ...controlWrapper, errors: colorError || controlWrapper.errors }"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <InputAdornmentFrame
      family="shadcn"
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
        <ClearableField
          v-if="textEntry"
          class="jsonforms-color-text"
          :show="clearable && !!textValue"
          :disabled="!editable"
          @clear="clear"
        >
          <Input
            :id="`${control.id}-input`"
            :model-value="textValue"
            :disabled="!control.enabled"
            :readonly="control.readonly"
            :placeholder="placeholder"
            v-bind="shadcnProps('input')"
            :aria-invalid="!!colorError || !!control.errors"
            :class="styles.control.input"
            :required="control.required"
            @update:model-value="changeText(String($event))"
            @focus="handleFocus"
            @blur="flushAndBlur"
          />
        </ClearableField>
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
  ClearableField,
  ControlWrapper,
  determineClearValue,
  useShadcnControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Input } from '@jsonforms-vue-shadcn-ui/input';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  clearable,
  shadcnProps,
  onChange,
  handleFocus,
  handleBlur,
} = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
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
