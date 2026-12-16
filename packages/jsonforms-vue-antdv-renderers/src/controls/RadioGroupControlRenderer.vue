<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="appliedOptions"
    :feedback-id="feedback.id"
  >
    <ClearableTextField
      :show="clearable && editable && choice.canClear.value"
      restore-focus
      @clear="choice.clear"
    >
      <RadioGroup
        :id="inputId(control)"
        :class="styles.control.input"
        :autofocus="appliedOptions.focus"
        role="radiogroup"
        :aria-label="control.label"
        :aria-orientation="orientation"
        :style="{
          display: 'flex',
          flexWrap: 'wrap',
          flexDirection: orientation === 'vertical' ? 'column' : 'row',
        }"
        :status="control.errors ? 'error' : undefined"
        :value="choice.selected.value"
        :options="choice.indexed.value"
        v-bind="native"
        :aria-invalid="feedback.invalid.value || undefined"
        :aria-describedby="feedback.describe(nativeOptions['aria-describedby'])"
        @focusin="feedback.focusEvents.onFocusin"
        @focusout="feedback.focusEvents.onFocusout"
        @update:value="choice.select"
      />
    </ClearableTextField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import ClearableTextField from './ClearableTextField.vue';
import {
  isRadioChoiceEditable,
  radioChoiceProps,
  resolveChoiceOrientation,
  useChoiceOptions,
  useRadioFeedback,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsEnumControl,
  useJsonFormsOneOfEnumControl,
  type RendererProps,
} from '@jsonforms/vue';
import { Radio } from 'ant-design-vue';
import { useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId } from './common';

import { computed } from 'vue';

const props = defineProps({ ...rendererProps<ControlElement>(), oneOf: Boolean });
const useChoice = props.oneOf ? useJsonFormsOneOfEnumControl : useJsonFormsEnumControl;
const RadioGroup = Radio.Group;
const {
  control,
  appliedOptions,
  clearable,
  antdvProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(useChoice(props as RendererProps<ControlElement>));
const nativeOptions = computed(() => antdvProps('RadioGroup'));
const native = computed(() => radioChoiceProps(control.value, nativeOptions.value));
const feedback = useRadioFeedback(controlWrapper, handleFocus, handleBlur);
const editable = computed(() => isRadioChoiceEditable(native.value));
const choice = useChoiceOptions(control, (value) => {
  if (editable.value) onChange(value);
});
const orientation = computed(() =>
  resolveChoiceOrientation(control.value.uischema.options, control.value.config),
);
</script>
