<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <div class="jsonforms-color-field">
      <span class="jsonforms-color-swatch" :class="{ 'jsonforms-color-swatch--empty': !hasColor }">
        <input
          class="jsonforms-color-picker"
          type="color"
          :value="pickerValue"
          :disabled="disabled"
          :aria-label="`Choose ${control.label} color`"
          @input="schedulePicker"
          @change="schedulePicker"
          @focus="handleFocus"
          @blur="flushAndBlur"
        />
      </span>
      <ClearableField
        :show="clearable && !!textValue"
        :disabled="disabled"
        @clear="onChange(clearValue)"
      >
        <Input
          :id="`${control.id}-input`"
          :class="styles.control.input"
          :model-value="textValue"
          :disabled="!control.enabled"
          :readonly="control.readonly"
          :placeholder="appliedOptions.placeholder ?? '#RRGGBB'"
          :required="control.required"
          :aria-invalid="!!control.errors"
          maxlength="9"
          v-bind="shadcnProps('input')"
          @update:model-value="updateText"
          @focus="handleFocus"
          @blur="flushAndBlur"
        />
      </ClearableField>
    </div>
  </ControlWrapper>
</template>

<script setup lang="ts">
import {
  createColorCommitter,
  isColor,
  sanitizeColorValue,
  toColorInputValue,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  ClearableField,
  ControlWrapper,
  determineClearValue,
  useShadcnControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { computed, onBeforeUnmount } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  clearable,
  shadcnProps,
  onChange,
  handleFocus,
  handleBlur,
} = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const textValue = computed(() =>
  typeof control.value.data === 'string' ? control.value.data : '',
);
const hasColor = computed(() => isColor(control.value.data));
const pickerValue = computed(() => toColorInputValue(control.value.data));
const disabled = computed(() => !control.value.enabled || control.value.readonly);
const commitPicker = createColorCommitter((value) => onChange(value));
const updateText = (value: string | number) =>
  onChange(sanitizeColorValue(String(value)) || clearValue);
const schedulePicker = (event: Event) =>
  commitPicker.schedule((event.target as HTMLInputElement).value);
const flushAndBlur = () => {
  commitPicker.flush();
  handleBlur();
};
onBeforeUnmount(commitPicker.cancel);
</script>

<style scoped>
.jsonforms-color-field {
  position: relative;
  width: 100%;
}
.jsonforms-color-field :deep(.jsonforms-shadcn-input) {
  padding-inline-start: 2.75rem;
}
.jsonforms-color-swatch {
  position: absolute;
  z-index: 3;
  inset-block: 0;
  inset-inline-start: 0.75rem;
  display: inline-flex;
  width: 1.5rem;
  height: 1.5rem;
  margin-block: auto;
  overflow: hidden;
  border: 1px solid currentColor;
  border-radius: 0.25rem;
}
.jsonforms-color-swatch--empty {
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
.jsonforms-color-picker {
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.jsonforms-color-swatch--empty .jsonforms-color-picker {
  opacity: 0;
}
</style>
