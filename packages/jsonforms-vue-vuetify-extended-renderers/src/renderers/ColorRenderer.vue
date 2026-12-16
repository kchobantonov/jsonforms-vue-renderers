<template>
  <ControlWrapper
    v-bind="{ ...controlWrapper, errors: colorInput.error || controlWrapper.errors }"
    :styles="styles"
    :applied-options="appliedOptions"
    :is-focused="isFocused"
  >
    <div class="jsonforms-color-field">
      <span v-if="!colorInput.textEntry">{{ computedLabel }}</span>
      <SharedColorPicker
        v-if="!inlinePicker"
        v-bind="pickerProps"
        v-on="pickerEvents"
        :id="colorInput.textEntry ? undefined : `${control.id}-input`"
      />
      <VTextField
        v-if="colorInput.textEntry"
        :id="`${control.id}-input`"
        class="jsonforms-color-text"
        :model-value="colorInput.text"
        :disabled="colorInput.inputDisabled"
        :readonly="control.readonly"
        :placeholder="colorInput.placeholder"
        v-bind="vuetifyProps('v-text-field')"
        :error-messages="colorInput.error || control.errors"
        :label="computedLabel"
        :hint="control.description"
        :persistent-hint="persistentHint()"
        :autofocus="appliedOptions.focus"
        :class="styles.control.input"
        :required="control.required"
        :clearable="clearable && colorInput.editable"
        @update:model-value="colorInput.changeText($event ?? '')"
        @focus="handleFocus"
        @blur="flushAndBlur"
      >
        <template v-if="inlinePicker" #prepend-inner>
          <InputAdornmentGroup :entries="startAdornments" edge="start" />
          <SharedColorPicker v-bind="pickerProps" v-on="pickerEvents" />
        </template>
        <template v-if="endAdornments.length" #append-inner>
          <InputAdornmentGroup :entries="endAdornments" edge="end" />
        </template>
      </VTextField>
    </div>
    <p v-if="!colorInput.textEntry && colorInput.error" role="alert">{{ colorInput.error }}</p>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { useVuetifyControl } from '../util/controlFeedback';
import {
  InputAdornmentGroup,
  SharedColorPicker,
  useColorInput,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useInputAdornments } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper, determineClearValue } from '@jsonforms/vue-vuetify';
import { VTextField } from 'vuetify/components';
import { computed, reactive } from 'vue';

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

const colorInput = reactive(useColorInput(control, appliedOptions, onChange, clearValue));
const { startAdornments, endAdornments } = useInputAdornments(() => appliedOptions.value);
const inlinePicker = computed(
  () =>
    colorInput.textEntry && (startAdornments.value.length > 0 || endAdornments.value.length > 0),
);
const pickerProps = computed(() => ({
  label: control.value.label,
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
