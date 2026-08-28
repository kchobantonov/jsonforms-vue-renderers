<template>
  <AntdvCellContent :errors="cell.errors">
    <Input
      :id="antdvCellInputId(cell)"
      :value="textValue"
      :disabled="disabled"
      :readonly="cell.readonly"
      :placeholder="appliedOptions.placeholder ?? '#RRGGBB'"
      :status="cell.errors ? 'error' : undefined"
      :allow-clear="clearable"
      :maxlength="9"
      v-bind="antdvProps('Input')"
      @update:value="updateText"
      @focus="handleFocus"
      @blur="flushAndBlur"
    >
      <template #prefix>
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
      </template>
    </Input>
  </AntdvCellContent>
</template>

<script setup lang="ts">
import {
  createColorCommitter,
  isColor,
  sanitizeColorValue,
  toColorInputValue,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  AntdvCellContent,
  antdvCellInputId,
  determineClearValue,
  isAntdvCellInputDisabled,
  useAntdvCell,
} from '@chobantonov/jsonforms-vue-antdv-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { Input } from 'ant-design-vue';
import { computed, onBeforeUnmount } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const { cell, antdvProps, appliedOptions, clearable, handleBlur, handleFocus, onChange } =
  useAntdvCell(useJsonFormsCell(props as RendererProps<ControlElement>));
const textValue = computed(() => (typeof cell.value.data === 'string' ? cell.value.data : ''));
const hasColor = computed(() => isColor(cell.value.data));
const pickerValue = computed(() => toColorInputValue(cell.value.data));
const disabled = computed(() => isAntdvCellInputDisabled(cell.value));
const commitPicker = createColorCommitter((value) => onChange(value));
const updateText = (value: string) => onChange(sanitizeColorValue(value) || clearValue);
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
