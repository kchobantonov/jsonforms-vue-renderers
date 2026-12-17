<template>
  <AntdvCellContent :errors="colorInput.error || cell.errors">
    <div class="jsonforms-color-field">
      <ColorPicker
        :label="colorInput.label"
        :id="colorInput.textEntry ? undefined : antdvCellInputId(cell)"
        v-bind="colorInput.picker"
        :clearable="clearable && !!colorInput.text"
        @change="colorInput.changeColor"
        @clear="colorInput.clear"
        @focus="handleFocus"
        @blur="handleBlur"
      />
      <Input
        v-if="colorInput.textEntry"
        :id="antdvCellInputId(cell)"
        :aria-label="colorInput.label"
        :class="'jsonforms-color-text'"
        :value="colorInput.text"
        :disabled="colorInput.inputDisabled"
        :readonly="cell.readonly"
        :placeholder="colorInput.placeholder"
        :autofocus="colorInput.focusText"
        v-bind="mergeProps(antdvProps('Input'), colorInput.textEvents)"
        :status="colorInput.error || cell.errors ? 'error' : undefined"
        :allow-clear="clearable && colorInput.editable"
        @update:value="colorInput.changeText($event ?? '')"
        @focus="handleFocus"
        @blur="flushAndBlur"
      />
    </div>
  </AntdvCellContent>
</template>

<script setup lang="ts">
import ColorPicker from '../components/ColorPicker.vue';
import { mergeProps, reactive } from 'vue';
import { useColorCellInput } from '@chobantonov/jsonforms-vue-extended-renderers';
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
const colorInput = reactive(useColorCellInput(cell, appliedOptions, onChange, clearValue));
function flushAndBlur() {
  colorInput.flush();
  handleBlur();
}
</script>
