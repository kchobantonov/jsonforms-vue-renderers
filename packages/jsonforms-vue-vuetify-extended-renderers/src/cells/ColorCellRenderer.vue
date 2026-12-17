<template>
  <CellContent :errors="colorInput.error || cell.errors">
    <VTextField
      v-if="colorInput.textEntry"
      :id="inputId(cell)"
      :aria-label="colorInput.label"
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
    >
      <template #prepend-inner>
        <ColorPicker inline v-bind="pickerProps" v-on="pickerEvents" />
      </template>
    </VTextField>
    <ColorPicker v-else :id="inputId(cell)" v-bind="pickerProps" v-on="pickerEvents" />
  </CellContent>
</template>

<script setup lang="ts">
import { computed, mergeProps, reactive } from 'vue';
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
const pickerProps = computed(() => ({
  label: colorInput.label,
  ...colorInput.picker,
  clearable: clearable.value && !!colorInput.text,
}));
const pickerEvents = {
  change: colorInput.changeColor,
  clear: colorInput.clear,
  focus: handleFocus,
  blur: handleBlur,
};
function flushAndBlur() {
  colorInput.flush();
  handleBlur();
}
</script>
