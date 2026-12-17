<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="appliedOptions"
    :feedback-id="feedbackId"
  >
    <SignatureField
      :control="control"
      :options="appliedOptions"
      :clearable="clearable"
      :feedback-id="feedbackId"
      :style="{
        '--signature-surface': token.colorBgContainer,
        '--signature-border': token.colorBorder,
        '--signature-active': token.colorPrimary,
        '--signature-invalid': token.colorError,
        '--signature-radius': `${token.borderRadius}px`,
      }"
      @focusin="handleFocus"
      @focusout="handleBlur"
      @change="onChange($event ?? clearValue)"
    >
      <template #action="{ text, attrs, primary }">
        <Button v-bind="attrs" :type="primary ? 'primary' : 'default'">{{ text }}</Button>
      </template>
    </SignatureField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import {
  SignatureField,
  useSignatureFeedbackId,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import {
  ControlWrapper,
  determineClearValue,
  useAntdvControl,
} from '@chobantonov/jsonforms-vue-antdv-renderers';
import { Button, theme } from 'ant-design-vue';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  clearable,
  handleFocus,
  handleBlur,
  onChange,
} = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const clearValue = determineClearValue('');
const feedbackId = useSignatureFeedbackId(controlWrapper);
const { token } = theme.useToken();
</script>
