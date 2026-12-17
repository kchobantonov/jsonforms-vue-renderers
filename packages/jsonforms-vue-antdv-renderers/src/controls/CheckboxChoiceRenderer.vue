<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableTextField :show="choice.canClear.value" restore-focus multiline @clear="choice.clear">
      <div
        v-bind="choice.groupAttrs.value"
        :aria-describedby="feedback.describedBy.value"
        :aria-invalid="feedback.invalid.value"
      >
        <Checkbox
          v-for="(option, index) in choice.options.value"
          :id="index === 0 ? inputId(control) : undefined"
          :key="index"
          :checked="option.checked"
          :aria-label="option.label"
          v-bind="antdvProps('Checkbox')"
          :disabled="option.disabled || antdvProps('Checkbox').disabled === true"
          :aria-readonly="choice.inspectReadonly.value || undefined"
          @update:checked="choice.toggle(option.value, $event)"
          @focus="handleFocus"
          @blur="handleBlur"
        >
          {{ option.label }}
        </Checkbox>
      </div>
    </ClearableTextField>
    <ArrayChoiceFeedback
      :buttons="arrayChoiceButtons"
      :id="feedback.id.value"
      :required-id="feedback.requiredId.value"
      :entries="feedback.entries.value"
      :removable="choice.canRemoveAt"
      @remove="choice.removeImported"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { ArrayChoiceFeedback } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useCheckboxChoiceFeedback,
  useCheckboxChoices,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsMultiEnumControl, type RendererProps } from '@jsonforms/vue';
import { Checkbox } from 'ant-design-vue';
import { useAntdvControl } from '../util';
import ClearableTextField from './ClearableTextField.vue';
import ControlWrapper from './ControlWrapper.vue';
import { inputId } from './common';

import { arrayChoiceButtons } from './arrayChoiceButtons';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  appliedOptions,
  controlWrapper,
  antdvProps,
  handleFocus,
  handleBlur,
  onChange,
  styles,
} = useAntdvControl(useJsonFormsMultiEnumControl(props as RendererProps<ControlElement>));
const choice = useCheckboxChoices(control, appliedOptions, onChange, () => props.schema);
const feedback = useCheckboxChoiceFeedback(control);
</script>
