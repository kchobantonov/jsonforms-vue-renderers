<template>
  <CellContent :errors="colorInput.error || cell.errors">
    <div class="jsonforms-color-field">
      <ColorPicker
        :label="colorInput.label"
        :id="colorInput.textEntry ? undefined : inputId(cell)"
        v-bind="colorInput.picker"
        :clearable="clearable && !!colorInput.text"
        @change="colorInput.changeColor"
        @clear="colorInput.clear"
        @focus="handleFocus"
        @blur="handleBlur"
      />
      <VTextField
        v-if="colorInput.textEntry"
        :id="inputId(cell)"
        :aria-label="colorInput.label"
        :class="'jsonforms-color-text'"
        :model-value="colorInput.text"
        :disabled="colorInput.inputDisabled"
        :readonly="cell.readonly"
        :placeholder="colorInput.placeholder"
        :autofocus="colorInput.focusText"
        v-bind="mergeProps(vuetifyProps('v-text-field'), colorInput.textEvents)"
        density="compact"
        hide-details
        :clearable="clearable && colorInput.editable"
        @update:model-value="colorInput.changeText($event ?? '')"
        @focus="handleFocus"
        @blur="flushAndBlur"
      />
    </div>
  </CellContent>
</template>

<script setup lang="ts">
import { mergeProps, reactive } from 'vue';
import { useColorCellInput } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { determineClearValue } from '@jsonforms/vue-vuetify';
import { VTextField } from 'vuetify/components';
import ColorPicker from '../components/ColorPicker.vue';
import CellContent from './CellContent.vue';
import { inputId, useVuetifyExtendedCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange, vuetifyProps } =
  useVuetifyExtendedCell(useJsonFormsCell(props as RendererProps<ControlElement>));
const colorInput = reactive(useColorCellInput(cell, appliedOptions, onChange, clearValue));
function flushAndBlur() {
  colorInput.flush();
  handleBlur();
}
</script>
