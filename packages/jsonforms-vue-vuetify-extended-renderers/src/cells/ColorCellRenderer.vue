<template>
  <CellContent :errors="colorInput.error || cell.errors">
    <div class="jsonforms-color-field">
      <SharedColorPicker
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
        :class="'jsonforms-color-text'"
        :model-value="colorInput.text"
        :disabled="colorInput.inputDisabled"
        :readonly="cell.readonly"
        :placeholder="colorInput.placeholder"
        v-bind="vuetifyProps('v-text-field')"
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
import { reactive } from 'vue';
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
const colorInput = reactive(useColorInput(cell, appliedOptions, onChange, clearValue));
function flushAndBlur() {
  colorInput.flush();
  handleBlur();
}
</script>
