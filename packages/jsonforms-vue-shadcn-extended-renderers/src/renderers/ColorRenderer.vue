<template>
  <ControlWrapper
    v-bind="{ ...controlWrapper, errors }"
    :feedback-id="feedbackId"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <InputAdornmentFrame
      family="shadcn"
      :options="colorInput.textEntry ? appliedOptions : undefined"
      :invalid="!!colorInput.error || !!control.errors"
    >
      <div class="jsonforms-color-field">
        <ColorPicker v-bind="pickerProps" v-on="pickerEvents" />
        <ClearableField
          v-if="colorInput.textEntry"
          class="jsonforms-color-text"
          :show="clearable && !!colorInput.text"
          :disabled="!colorInput.editable"
          @clear="colorInput.clear"
        >
          <Input
            :id="`${control.id}-input`"
            :model-value="colorInput.text"
            :disabled="colorInput.inputDisabled"
            :readonly="control.readonly"
            :placeholder="colorInput.placeholder"
            :autofocus="colorInput.focusText"
            v-bind="mergeProps(shadcnProps('input'), colorInput.textEvents)"
            :aria-invalid="!!errors"
            :aria-describedby="feedbackId"
            :class="styles.control.input"
            :required="control.required"
            @update:model-value="colorInput.changeText(String($event))"
            @focus="handleFocus"
            @blur="flushAndBlur"
          />
        </ClearableField>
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
const binding = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const { control, controlWrapper, styles, appliedOptions, clearable, shadcnProps, handleFocus } =
  binding;
const { colorInput, errors, feedbackId, pickerProps, pickerEvents, flushAndBlur } = useColorControl(
  binding,
  clearValue,
);
</script>
