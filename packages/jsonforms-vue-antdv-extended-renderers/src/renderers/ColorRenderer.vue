<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <Input
      :id="`${control.id}-input`"
      :class="styles.control.input"
      :value="textValue"
      :disabled="!control.enabled"
      :readonly="control.readonly"
      :placeholder="appliedOptions.placeholder ?? '#RRGGBB'"
      :status="control.errors ? 'error' : undefined"
      :allow-clear="clearable"
      :maxlength="9"
      v-bind="antdvProps('Input')"
      @update:value="updateText"
      @focus="handleFocus"
      @blur="flushAndBlur"
    >
      <template #prefix>
        <span
          class="jsonforms-color-swatch"
          :class="{ 'jsonforms-color-swatch--empty': !hasColor }"
        >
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
      </template>
    </Input>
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
  useAntdvControl,
} from '@chobantonov/jsonforms-vue-antdv-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Input } from 'ant-design-vue';
import { computed, onBeforeUnmount } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  clearable,
  antdvProps,
  onChange,
  handleFocus,
  handleBlur,
} = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const textValue = computed(() =>
  typeof control.value.data === 'string' ? control.value.data : '',
);
const hasColor = computed(() => isColor(control.value.data));
const pickerValue = computed(() => toColorInputValue(control.value.data));
const disabled = computed(() => !control.value.enabled || control.value.readonly);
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
.jsonforms-color-swatch {
  position: relative;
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
</style>
