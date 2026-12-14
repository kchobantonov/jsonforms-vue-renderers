<template>
  <ShadcnCellContent :errors="colorError || cell.errors">
    <div class="jsonforms-color-field">
      <SharedColorPicker
        :id="textEntry ? undefined : shadcnCellInputId(cell)"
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
          :id="shadcnCellInputId(cell)"
          :value="textValue"
          :disabled="!cell.enabled"
          :readonly="cell.readonly"
          :placeholder="placeholder"
          :aria-invalid="!!colorError || !!cell.errors"
          @input="changeText(($event.target as HTMLInputElement).value)"
          @focus="handleFocus"
          @blur="flushAndBlur"
        />
      </ClearableField>
    </div>
  </ShadcnCellContent>
</template>

<script setup lang="ts">
import { SharedColorPicker, useColorInput } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  ClearableField,
  ShadcnCellContent,
  determineClearValue,
  shadcnCellInputId,
  useShadcnCell,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { Input } from '@jsonforms-vue-shadcn-ui/input';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange } = useShadcnCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
);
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
} = useColorInput(cell, appliedOptions, onChange, clearValue);
function flushAndBlur() {
  flush();
  handleBlur();
}
</script>
