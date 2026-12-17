<template>
  <ControlWrapper
    v-bind="field.controlWrapper"
    :styles="field.styles"
    :applied-options="field.appliedOptions"
  >
    <InputAdornmentFrame
      family="shadcn"
      :options="field.appliedOptions"
      :invalid="!!field.control.errors"
    >
      <ClearableField
        :show="field.clearable && !isDisabled(field.control) && !!field.text.value"
        @clear="field.text.clearText"
      >
        <Textarea
          :id="inputId(field.control)"
          :aria-label="field.appliedOptions.hideLabel ? field.control.label : undefined"
          :class="['jsonforms-shadcn-textarea', field.styles.control.input]"
          :rows="field.appliedOptions.rows ?? 3"
          v-bind="mergeProps(field.text.events, field.shadcnProps('Textarea'))"
          :disabled="!field.control.enabled"
          :aria-required="field.control.required || undefined"
          :readonly="field.control.readonly"
          :autofocus="field.appliedOptions.focus"
          :placeholder="field.appliedOptions.placeholder"
          :aria-invalid="!!field.control.errors"
          :value="field.text.value"
          @input="field.text.commitText(($event.target as HTMLTextAreaElement).value)"
          @focus="field.handleFocus"
          @blur="field.handleBlur"
        />
      </ClearableField>
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { mergeProps } from 'vue';
import { InputAdornmentFrame } from '@chobantonov/jsonforms-vue-extended-renderers';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { Textarea } from '@jsonforms-vue-shadcn-ui/textarea';
import ControlWrapper from './ControlWrapper.vue';
import ClearableField from './ClearableField.vue';
import { inputId, isDisabled, usePlainTextField } from './common';

const props = defineProps(rendererProps<ControlElement>());
const field = usePlainTextField(props, 'Textarea');
</script>
