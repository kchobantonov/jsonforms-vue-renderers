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
      class="signature-field"
      @focusin="handleFocus"
      @focusout="handleBlur"
      @change="onChange($event ?? clearValue)"
    >
      <template #action="{ text, attrs, primary }">
        <Button v-bind="attrs" :variant="primary ? 'default' : 'outline'">{{ text }}</Button>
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
  useShadcnControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';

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
} = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const clearValue = determineClearValue('');
const feedbackId = useSignatureFeedbackId(controlWrapper);
</script>

<style scoped>
.signature-field {
  width: 100%;
  --signature-surface: var(--jsonforms-shadcn-field-background, Canvas);
  --signature-border: var(--jsonforms-shadcn-border, GrayText);
  --signature-active: var(--jsonforms-shadcn-primary, Highlight);
  --signature-radius: var(--radius, 0.5rem);
  --signature-invalid: var(--jsonforms-shadcn-danger, #b91c1c);
}
</style>
