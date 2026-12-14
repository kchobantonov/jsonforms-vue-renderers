<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <InputAdornmentFrame
      family="antdv"
      :options="segments ? undefined : appliedOptions"
      :invalid="!!control.errors"
    >
      <PasswordField
        :id="inputId(control)"
        :path="control.path"
        :disabled="!control.enabled"
        :readonly="control.readonly"
        :autofocus="appliedOptions.focus"
        :placeholder="appliedOptions.placeholder"
        :aria-invalid="!!control.errors"
        :aria-label="appliedOptions.hideLabel ? control.label : undefined"
        :value="draftText ?? control.data ?? ''"
        :segments="segments"
        :clearable="clearable && !control.readonly"
        v-bind="textInput"
        @change="commitCode"
        @clear="onChange(clearValue)"
        @focus="handleFocus"
        @blur="handleBlur"
      >
        <template #default="{ input }">
          <Input
            :class="styles.control.input"
            :status="control.errors ? 'error' : undefined"
            v-bind="{ ...antdvProps('InputPassword'), ...input }"
            @update:value="onChange"
          />
        </template>
      </PasswordField>
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { InputAdornmentFrame, PasswordField } from '@chobantonov/jsonforms-vue-extended-renderers';
import { passwordBoxCount, useTextInput } from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Input } from 'ant-design-vue';
import { determineClearValue, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  appliedOptions,
  antdvProps,
  clearable,
  controlWrapper,
  handleBlur,
  flushTextChange,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
  300,
);
const segments = computed(() =>
  passwordBoxCount(appliedOptions.value.variant, control.value.schema, control.value.data),
);
const { draftText, events: textInput } = useTextInput(
  control,
  appliedOptions,
  flushTextChange,
  onChange,
);
function commitCode(value: string) {
  onChange(value);
  flushTextChange();
}
</script>
