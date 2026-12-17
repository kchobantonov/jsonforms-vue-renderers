<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="appliedOptions"
    :error-id="errorId"
  >
    <InputAdornmentFrame family="antdv" :options="appliedOptions" :invalid="!!control.errors">
      <ChoiceField
        :id="inputId(control)"
        :target="control"
        :options="appliedOptions"
        :native-props="antdvProps('Select')"
        :clearable="clearable"
        :input-class="styles.control.input"
        :required="control.required"
        :label="control.label"
        :invalid="!!control.errors"
        :error-id="errorId"
        @change="onChange"
        @focus="handleFocus"
        @blur="handleBlur"
      />
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import ChoiceField from './ChoiceField.vue';
import { InputAdornmentFrame } from '@chobantonov/jsonforms-vue-extended-renderers';
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsEnumControl,
  useJsonFormsOneOfEnumControl,
  type RendererProps,
} from '@jsonforms/vue';
import { useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { useId } from 'vue';
import { inputId } from './common';

const props = defineProps({ ...rendererProps<ControlElement>(), oneOf: Boolean });
const useChoice = props.oneOf ? useJsonFormsOneOfEnumControl : useJsonFormsEnumControl;
const errorId = `jsonforms-choice-error-${useId()}`;
const {
  control,
  appliedOptions,
  antdvProps,
  clearable,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(useChoice(props as RendererProps<ControlElement>));
</script>
