<template>
  <CellContent :errors="cell.errors">
    <v-text-field
      :id="inputId(cell)"
      :model-value="textValue"
      :disabled="isInputDisabled(cell)"
      :readonly="cell.readonly"
      :placeholder="appliedOptions.placeholder ?? '#RRGGBB'"
      :clearable="clearable"
      maxlength="9"
      density="compact"
      hide-details
      v-bind="vuetifyProps('v-text-field')"
      @update:model-value="updateText"
      @focus="handleFocus"
      @blur="flushAndBlur"
    >
      <template #prepend-inner>
        <span
          class="jsonforms-color-cell-swatch"
          :class="{ 'jsonforms-color-cell-swatch--empty': !hasColor }"
        >
          <input
            class="jsonforms-color-cell-picker"
            type="color"
            :value="pickerValue"
            :disabled="isInputDisabled(cell)"
            aria-label="Choose color"
            @input="schedulePicker"
            @change="schedulePicker"
            @focus="handleFocus"
            @blur="flushAndBlur"
          />
        </span>
      </template>
    </v-text-field>
  </CellContent>
</template>

<script setup lang="ts">
import {
  createColorCommitter,
  isColor,
  sanitizeColorValue,
  toColorInputValue,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { determineClearValue } from '@jsonforms/vue-vuetify';
import { computed, onBeforeUnmount } from 'vue';
import { VTextField } from 'vuetify/components';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useVuetifyExtendedCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange, vuetifyProps } =
  useVuetifyExtendedCell(useJsonFormsCell(props as RendererProps<ControlElement>));
const textValue = computed(() => (typeof cell.value.data === 'string' ? cell.value.data : ''));
const hasColor = computed(() => isColor(cell.value.data));
const pickerValue = computed(() => toColorInputValue(cell.value.data));
const commitPicker = createColorCommitter((value) => onChange(value));
const updateText = (value: string | null) =>
  onChange(sanitizeColorValue(value ?? '') || clearValue);
const schedulePicker = (event: Event) =>
  commitPicker.schedule((event.target as HTMLInputElement).value);
const flushAndBlur = () => {
  commitPicker.flush();
  handleBlur();
};
onBeforeUnmount(commitPicker.cancel);
</script>

<style scoped>
.jsonforms-color-cell-swatch {
  position: relative;
  display: inline-flex;
  width: 1.25rem;
  height: 1.25rem;
  overflow: hidden;
  border: 1px solid currentColor;
  border-radius: 0.25rem;
}
.jsonforms-color-cell-swatch--empty {
  background-color: #fff;
  background-image:
    linear-gradient(45deg, #bbb 25%, transparent 25%),
    linear-gradient(-45deg, #bbb 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #bbb 75%),
    linear-gradient(-45deg, transparent 75%, #bbb 75%);
  background-position:
    0 0,
    0 0.25rem,
    0.25rem -0.25rem,
    -0.25rem 0;
  background-size: 0.5rem 0.5rem;
}
.jsonforms-color-cell-picker {
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.jsonforms-color-cell-swatch--empty .jsonforms-color-cell-picker {
  opacity: 0;
}
</style>
