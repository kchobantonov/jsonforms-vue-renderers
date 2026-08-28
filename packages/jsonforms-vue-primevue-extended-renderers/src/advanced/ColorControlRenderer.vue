<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :is-focused="isFocused"
    :applied-options="appliedOptions"
  >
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
      <InputText
        :id="`${control.id}-input`"
        :class="styles.control.input"
        :model-value="textValue"
        :disabled="!control.enabled"
        :readonly="control.readonly"
        :placeholder="appliedOptions.placeholder ?? '#RRGGBB'"
        :invalid="!!control.errors"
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
        class="jsonforms-color-clear"
        @click="onChange(clearValue)"
        >×</Button
      >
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
  ControlWrapper,
  determineClearValue,
  usePrimeVueControl,
} from '@chobantonov/jsonforms-vue-primevue-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import { computed, onBeforeUnmount } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  controlWrapper,
  styles,
  isFocused,
  appliedOptions,
  clearable,
  onChange,
  handleFocus,
  handleBlur,
  primevueProps,
} = usePrimeVueControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const textValue = computed(() =>
  typeof control.value.data === 'string' ? control.value.data : '',
);
const hasColor = computed(() => isColor(control.value.data));
const pickerValue = computed(() => toColorInputValue(control.value.data));
const disabled = computed(() => !control.value.enabled || control.value.readonly);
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
.jsonforms-color-field {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
}
.jsonforms-color-field :deep(input[type='text']) {
  padding-inline-start: 2.75rem;
  padding-inline-end: 2.5rem;
}
.jsonforms-color-swatch {
  position: absolute;
  z-index: 2;
  inset-inline-start: 0.75rem;
  display: inline-flex;
  width: 1.5rem;
  height: 1.5rem;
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
.jsonforms-color-clear {
  position: absolute;
  inset-inline-end: 0.25rem;
}
</style>
