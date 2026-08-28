<template>
  <control-wrapper
    v-bind="controlWrapper"
    :styles="styles"
    :is-focused="isFocused"
    :applied-options="appliedOptions"
  >
    <v-text-field
      :id="`${control.id}-input`"
      :class="styles.control.input"
      :model-value="textValue"
      :disabled="!control.enabled"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? '#RRGGBB'"
      :label="computedLabel"
      :hint="control.description"
      :persistent-hint="persistentHint()"
      :required="control.required"
      :error-messages="control.errors"
      :clearable="clearable"
      maxlength="9"
      v-bind="vuetifyProps('v-text-field')"
      @update:model-value="updateText"
      @focus="handleFocus"
      @blur="flushAndBlur"
    >
      <template #prepend-inner>
        <span
          class="jsonforms-color-swatch"
          :class="{ 'jsonforms-color-swatch--empty': !hasColor }"
        >
          <input
            class="jsonforms-color-picker"
            type="color"
            :value="pickerValue"
            :disabled="!control.enabled || control.readonly"
            :aria-label="`Choose ${control.label} color`"
            @input="schedulePicker"
            @change="schedulePicker"
            @focus="handleFocus"
            @blur="flushAndBlur"
          />
        </span>
      </template>
    </v-text-field>
  </control-wrapper>
</template>

<script setup lang="ts">
import {
  createColorCommitter,
  isColor,
  sanitizeColorValue,
  toColorInputValue,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper, determineClearValue, useVuetifyControl } from '@jsonforms/vue-vuetify';
import { computed, onBeforeUnmount } from 'vue';
import { VTextField } from 'vuetify/components';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  controlWrapper,
  styles,
  isFocused,
  appliedOptions,
  computedLabel,
  clearable,
  onChange,
  handleFocus,
  handleBlur,
  persistentHint,
  vuetifyProps,
} = useVuetifyControl(useJsonFormsControl(props as RendererProps<ControlElement>));

const textValue = computed(() =>
  typeof control.value.data === 'string' ? control.value.data : '',
);
const hasColor = computed(() => isColor(control.value.data));
const pickerValue = computed(() => toColorInputValue(control.value.data));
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
