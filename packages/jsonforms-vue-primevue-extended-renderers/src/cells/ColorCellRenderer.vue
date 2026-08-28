<template>
  <PrimeVueCellContent :errors="cell.errors">
    <div class="jsonforms-color-cell-field">
      <span
        class="jsonforms-color-cell-swatch"
        :class="{ 'jsonforms-color-cell-swatch--empty': !hasColor }"
      >
        <input
          class="jsonforms-color-cell-picker"
          type="color"
          :value="pickerValue"
          :disabled="disabled"
          aria-label="Choose color"
          @input="schedulePicker"
          @change="schedulePicker"
          @focus="handleFocus"
          @blur="flushAndBlur"
        />
      </span>
      <InputText
        :id="primeVueCellInputId(cell)"
        :model-value="textValue"
        :disabled="disabled"
        :readonly="cell.readonly"
        :placeholder="appliedOptions.placeholder ?? '#RRGGBB'"
        :invalid="!!cell.errors"
        maxlength="9"
        fluid
        v-bind="primevueProps('InputText')"
        @update:model-value="updateText"
        @focus="handleFocus"
        @blur="flushAndBlur"
      />
      <Button
        v-if="clearable && textValue"
        type="button"
        severity="secondary"
        text
        rounded
        aria-label="Clear color"
        class="jsonforms-color-cell-clear"
        @click="onChange(clearValue)"
        >×</Button
      >
    </div>
  </PrimeVueCellContent>
</template>

<script setup lang="ts">
import {
  createColorCommitter,
  isColor,
  sanitizeColorValue,
  toColorInputValue,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  PrimeVueCellContent,
  determineClearValue,
  isPrimeVueCellInputDisabled,
  primeVueCellInputId,
  usePrimeVueCell,
} from '@chobantonov/jsonforms-vue-primevue-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import { computed, onBeforeUnmount } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange, primevueProps } =
  usePrimeVueCell(useJsonFormsCell(props as RendererProps<ControlElement>));
const textValue = computed(() => (typeof cell.value.data === 'string' ? cell.value.data : ''));
const hasColor = computed(() => isColor(cell.value.data));
const pickerValue = computed(() => toColorInputValue(cell.value.data));
const disabled = computed(() => isPrimeVueCellInputDisabled(cell.value));
const commitPicker = createColorCommitter((value) => onChange(value));
const updateText = (value: string | undefined) =>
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
.jsonforms-color-cell-field {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
}
.jsonforms-color-cell-field :deep(input[type='text']) {
  padding-inline-start: 2.5rem;
  padding-inline-end: 2.25rem;
}
.jsonforms-color-cell-swatch {
  position: absolute;
  z-index: 2;
  inset-inline-start: 0.6rem;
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
.jsonforms-color-cell-clear {
  position: absolute;
  inset-inline-end: 0.15rem;
}
</style>
