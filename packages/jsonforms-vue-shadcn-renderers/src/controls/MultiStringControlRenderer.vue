<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <InputAdornmentFrame family="shadcn" :options="appliedOptions" :invalid="!!control.errors">
      <ClearableField :show="clearable && !isDisabled(control) && !!value" @clear="clearText">
        <Textarea
          :id="inputId(control)"
          :aria-label="appliedOptions.hideLabel ? control.label : undefined"
          :class="['jsonforms-shadcn-textarea', styles.control.input]"
          :disabled="!control.enabled"
          :readonly="control.readonly"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder"
          :aria-invalid="!!control.errors"
          :value="value"
          :rows="appliedOptions.rows ?? 3"
          v-bind="mergeProps(textInput, shadcnProps('Textarea'))"
          @input="commitText(($event.target as HTMLTextAreaElement).value)"
          @focus="handleFocus"
          @blur="handleBlur"
        />
      </ClearableField>
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { mergeProps } from 'vue';
import { InputAdornmentFrame } from '@chobantonov/jsonforms-vue-extended-renderers';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Textarea } from '@jsonforms-vue-shadcn-ui/textarea';
import { determineClearValue, useShadcnTextControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import ClearableField from './ClearableField.vue';
import { inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  clearable,
  appliedOptions,
  shadcnProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  styles,
  text: { value, events: textInput, commitText, clearText },
} = useShadcnTextControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  determineClearValue(''),
);
</script>
