<template>
  <CellContent :errors="colorError || cell.errors">
    <div class="jsonforms-color-field">
      <SharedColorPicker
        :id="textEntry ? undefined : inputId(cell)"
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
      <VTextField
        v-if="textEntry"
        :id="inputId(cell)"
        :class="'jsonforms-color-text'"
        :model-value="textValue"
        :disabled="!cell.enabled"
        :readonly="cell.readonly"
        :placeholder="placeholder"
        v-bind="vuetifyProps('v-text-field')"
        density="compact"
        hide-details
        :clearable="clearable && editable"
        @update:model-value="changeText($event ?? '')"
        @focus="handleFocus"
        @blur="flushAndBlur"
      />
    </div>
  </CellContent>
</template>

<script setup lang="ts">
import { SharedColorPicker, useColorInput } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { determineClearValue } from '@jsonforms/vue-vuetify';
import { VTextField } from 'vuetify/components';
import CellContent from './CellContent.vue';
import { inputId, useVuetifyExtendedCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange, vuetifyProps } =
  useVuetifyExtendedCell(useJsonFormsCell(props as RendererProps<ControlElement>));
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
