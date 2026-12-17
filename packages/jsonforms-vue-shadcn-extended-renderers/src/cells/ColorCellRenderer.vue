<template>
  <ShadcnCellContent :errors="colorInput.error || cell.errors">
    <div class="jsonforms-color-field">
      <ColorPicker
        :label="colorInput.label"
        :id="colorInput.textEntry ? undefined : shadcnCellInputId(cell)"
        v-bind="colorInput.picker"
        :clearable="clearable && !!colorInput.text"
        @change="colorInput.changeColor"
        @clear="colorInput.clear"
        @focus="handleFocus"
        @blur="handleBlur"
      />
      <ClearableField
        v-if="colorInput.textEntry"
        class="jsonforms-color-text"
        :show="clearable && !!colorInput.text"
        :disabled="!colorInput.editable"
        @clear="colorInput.clear"
      >
        <Input
          :id="shadcnCellInputId(cell)"
          :aria-label="colorInput.label"
          :model-value="colorInput.text"
          :disabled="colorInput.inputDisabled"
          :readonly="cell.readonly"
          :placeholder="colorInput.placeholder"
          :autofocus="colorInput.focusText"
          :aria-invalid="!!colorInput.error || !!cell.errors"
          v-bind="colorInput.textEvents"
          @update:model-value="colorInput.changeText($event)"
          @focus="handleFocus"
          @blur="flushAndBlur"
        />
      </ClearableField>
    </div>
  </ShadcnCellContent>
</template>

<script setup lang="ts">
import ColorPicker from '../components/ColorPicker.vue';
import { reactive } from 'vue';
import { useColorCellInput } from '@chobantonov/jsonforms-vue-extended-renderers';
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
const colorInput = reactive(useColorCellInput(cell, appliedOptions, onChange, clearValue));
function flushAndBlur() {
  colorInput.flush();
  handleBlur();
}
</script>
