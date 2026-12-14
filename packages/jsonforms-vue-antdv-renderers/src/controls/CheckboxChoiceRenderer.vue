<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableTextField :show="canClear" restore-focus multiline @clear="clear">
      <div v-bind="groupAttrs" :aria-describedby="describedBy" :aria-invalid="invalid">
        <Checkbox
          v-for="(option, index) in options"
          :id="index === 0 ? inputId(control) : undefined"
          :key="index"
          :checked="option.checked"
          :disabled="option.disabled"
          :aria-label="option.label"
          v-bind="antdvProps('Checkbox')"
          @update:checked="toggle(option.value, $event)"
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
      :removable="canRemoveAt"
      @remove="removeImported"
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
const { groupAttrs, options, toggle, canRemoveAt, removeImported, canClear, clear } =
  useCheckboxChoices(control, appliedOptions, onChange);
const { id: feedbackId, entries, describedBy, invalid } = useArrayChoiceFeedback(control, true);
</script>
