<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :is-focused="isFocused"
    :applied-options="appliedOptions"
  >
    <label v-if="showCodeLabel" :for="id">{{ computedLabel }}</label>
    <PasswordField
      v-bind="{ ...passwordFieldAttributes(control, appliedOptions), ...textInput }"
      :aria-label="control.label"
      :value="value"
      :segments="segments"
      :clearable="canClear"
      :action-appearance="actionAppearance"
      actions-in-input
      @change="commitCode"
      @clear="clearText()"
      @focus="handleFocus"
      @blur="blur"
    >
      <template #code="{ input, revealed }">
        <PasswordOtpInput
          :input="input"
          :length="segments!"
          :masked="!revealed"
          :restrict="appliedOptions.restrict"
          @change="commitCode"
        />
      </template>
      <template #default="{ input, actions }">
        <VTextField
          :class="styles.control.input"
          :label="computedLabel"
          :hint="control.description"
          :persistent-hint="persistentHint()"
          :required="control.required"
          :error-messages="control.errors"
          v-bind="editorProps(input)"
          @update:model-value="commitText($event ?? '')"
        >
          <template v-if="startAdornments.length" #prepend-inner>
            <InputAdornmentGroup :entries="startAdornments" edge="start" />
          </template>
          <template #append-inner>
            <PasswordActions v-bind="actions" :show-clear="false" />
            <InputAdornmentGroup :entries="endAdornments" edge="end" />
          </template>
          <template v-if="actions.showClear" #clear="{ props: clearActions }">
            <TextClearButton
              @focus="clearActions.onFocus"
              @blur="clearActions.onBlur"
              @clear="actions.onClear"
            />
          </template>
          <template v-if="$slots.prepend" #prepend><slot name="prepend" /></template>
          <template v-if="$slots.append" #append><slot name="append" /></template>
        </VTextField>
      </template>
    </PasswordField>
    <p v-if="codeError" role="alert">{{ codeError }}</p>
    <p v-else-if="codeHint">{{ codeHint }}</p>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { useVuetifyControl } from '../util/controlFeedback';
import {
  InputAdornmentGroup,
  PasswordActions,
  PasswordField,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  applyControlValueOptions,
  controlInputId,
  useInputAdornments,
  useDeferredChange,
  passwordFieldAttributes,
  usePasswordInput,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper, determineClearValue } from '@jsonforms/vue-vuetify';
import { computed } from 'vue';
import { VBtn, VTextField } from 'vuetify/components';
import TextClearButton from '../components/TextClearButton.vue';
import PasswordOtpInput from '../components/PasswordOtpInput.vue';

const props = defineProps(rendererProps<ControlElement>());
const binding = useJsonFormsControl(props as RendererProps<ControlElement>);
const clearValue = determineClearValue('');
const actionAppearance = {
  button: VBtn,
  buttonProps: { variant: 'text', size: 'small', density: 'compact', icon: true },
};
const {
  control,
  controlWrapper,
  styles,
  isFocused,
  appliedOptions,
  computedLabel,
  clearable,
  handleFocus,
  handleBlur,
  persistentHint,
  vuetifyProps,
} = useVuetifyControl(binding);
const { change, flush, pendingValue } = useDeferredChange(
  binding.control,
  binding.handleChange,
  300,
);
const id = computed(() => controlInputId(control.value));
const {
  segments,
  value,
  events: textInput,
  commitText,
  clearText,
  commitCode,
} = usePasswordInput({
  control,
  appliedOptions,
  flushTextChange: flush,
  onChange: (value, display) => {
    const current = control.value;
    const next = applyControlValueOptions(
      value,
      current.schema,
      appliedOptions.value,
      current.data,
    );
    change?.(current.path, next || clearValue, display);
  },
  pendingTextValue: pendingValue,
});
const showCodeLabel = computed(() => segments.value && !appliedOptions.value.hideLabel);
const canClear = computed(() => clearable.value && !control.value.readonly);
const codeError = computed(() => segments.value && control.value.errors);
const codeHint = computed(() => segments.value && persistentHint() && control.value.description);
const { startAdornments, endAdornments } = useInputAdornments(() => appliedOptions.value);

function editorProps({ value, ...attrs }: { value?: string; [key: string]: unknown }) {
  const native = vuetifyProps('v-text-field');
  return {
    'aria-labelledby': null,
    ...native,
    ...attrs,
    'aria-label': native['aria-label'] ?? native.label ?? attrs['aria-label'],
    modelValue: value,
    clearable: false,
  };
}
function blur() {
  flush();
  handleBlur();
}
</script>
