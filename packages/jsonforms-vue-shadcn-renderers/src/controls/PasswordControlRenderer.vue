<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <InputAdornmentFrame
      family="shadcn"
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
        :action-appearance="actionAppearance"
        v-bind="textInput"
        @change="commitCode"
        @clear="onChange(clearValue)"
        @focus="handleFocus"
        @blur="handleBlur"
      >
        <template #default="{ input }">
          <Input
            :class="styles.control.input"
            :aria-invalid="!!control.errors"
            v-bind="{ ...shadcnProps('Input'), ...input }"
            @input="onChange(($event.target as HTMLInputElement).value)"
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
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { EyeIcon, EyeOffIcon, XIcon } from '@lucide/vue';
import { determineClearValue, useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const actionAppearance = {
  button: Button,
  buttonProps: { variant: 'ghost', size: 'icon-xs' },
  icons: { clear: XIcon, show: EyeIcon, hide: EyeOffIcon },
};
const {
  control,
  clearable,
  appliedOptions,
  shadcnProps,
  controlWrapper,
  handleBlur,
  flushTextChange,
  handleFocus,
  onChange,
  styles,
} = useShadcnControl(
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
