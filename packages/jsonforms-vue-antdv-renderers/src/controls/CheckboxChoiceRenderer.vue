<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableTextField :show="choice.canClear.value" restore-focus multiline @clear="choice.clear">
      <div v-bind="choice.groupAttrs.value" :aria-describedby="describedBy" :aria-invalid="invalid">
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
      :id="feedbackId"
      :entries="entries"
      :removable="choice.canRemoveAt"
      @remove="choice.removeImported"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { ArrayChoiceFeedback } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useArrayChoiceFeedback,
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
const { id: feedbackId, entries, describedBy, invalid } = useArrayChoiceFeedback(control, true);
</script>
