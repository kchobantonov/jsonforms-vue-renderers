<template>
  <AntdvCellContent :errors="colorError || cell.errors">
    <div class="jsonforms-color-field">
      <SharedColorPicker
        :id="textEntry ? undefined : antdvCellInputId(cell)"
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
        :id="antdvCellInputId(cell)"
        :class="'jsonforms-color-text'"
        :value="textValue"
        :disabled="!cell.enabled"
        :readonly="cell.readonly"
        :placeholder="placeholder"
        v-bind="antdvProps('Input')"
        :status="colorError || cell.errors ? 'error' : undefined"
        :allow-clear="clearable && editable"
        @update:value="changeText($event ?? '')"
        @focus="handleFocus"
        @blur="flushAndBlur"
      />
    </div>
  </AntdvCellContent>
</template>

<script setup lang="ts">
import { SharedColorPicker, useColorInput } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  AntdvCellContent,
  antdvCellInputId,
  determineClearValue,
  useAntdvCell,
} from '@chobantonov/jsonforms-vue-antdv-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { Input } from 'ant-design-vue';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, antdvProps, appliedOptions, clearable, handleBlur, handleFocus, onChange } =
  useAntdvCell(useJsonFormsCell(props as RendererProps<ControlElement>));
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
