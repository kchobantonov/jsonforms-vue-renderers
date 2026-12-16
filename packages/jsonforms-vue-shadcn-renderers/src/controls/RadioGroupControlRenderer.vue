<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="appliedOptions"
    :feedback-id="feedback.id"
  >
    <ClearableField
      radio
      :show="clearable && choice.canClear.value"
      :disabled="!editable"
      @clear="choice.clear"
    >
      <RadioGroup
        class="jsonforms-shadcn-radio-group"
        :aria-label="control.label"
        :orientation="orientation"
        :model-value="choice.selected.value"
        v-bind="native"
        :aria-invalid="feedback.invalid.value || undefined"
        :aria-describedby="feedback.describe(nativeOptions['aria-describedby'])"
        @focusin="feedback.focusEvents.onFocusin"
        @focusout="feedback.focusEvents.onFocusout"
        @update:model-value="choice.select"
      >
        <label
          v-for="option in choice.indexed.value"
          :key="String(option.value)"
          class="jsonforms-shadcn-radio-row"
        >
          <RadioGroupItem
            :value="option.value"
            :aria-label="option.label"
            class="jsonforms-shadcn-radio"
          />
          <span>{{ option.label }}</span>
        </label>
      </RadioGroup>
    </ClearableField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import ClearableField from './ClearableField.vue';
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
import { RadioGroup, RadioGroupItem } from '@jsonforms-vue-shadcn-ui/radio-group';
import { useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';

import { computed } from 'vue';

const props = defineProps({ ...rendererProps<ControlElement>(), oneOf: Boolean });
const useChoice = props.oneOf ? useJsonFormsOneOfEnumControl : useJsonFormsEnumControl;
const {
  control,
  clearable,
  appliedOptions,
  shadcnProps,
  controlWrapper,
  handleFocus,
  handleBlur,
  onChange,
  styles,
} = useShadcnControl(useChoice(props as RendererProps<ControlElement>));
const nativeOptions = computed(() => shadcnProps('RadioGroupRoot'));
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
