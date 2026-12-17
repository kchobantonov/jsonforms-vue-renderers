<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :applied-options="appliedOptions"
    :is-focused="isFocused"
  >
    <VLabel v-if="!appliedOptions.hideLabel" :for="control.id + '-input'" :text="computedLabel" />
    <VInput
      :hint="control.description"
      :persistent-hint="persistentHint()"
      :focused="isFocused"
      :error-messages="control.errors"
    >
      <template #default="{ messagesId }">
        <SignatureField
          :control="control"
          :options="appliedOptions"
          :clearable="clearable"
          :feedback-id="control.errors || persistentHint() ? messagesId.value : undefined"
          class="signature-field"
          @focusin="handleFocus"
          @focusout="handleBlur"
          @change="onChange($event ?? clearValue)"
        >
          <template #action="{ text, attrs, primary }">
            <VBtn
              v-bind="attrs"
              :color="primary ? 'primary' : undefined"
              :variant="primary ? 'flat' : 'outlined'"
              >{{ text }}</VBtn
            >
          </template>
        </SignatureField>
      </template>
    </VInput>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { useVuetifyControl } from '../util/controlFeedback';
import { SignatureField } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper, determineClearValue } from '@jsonforms/vue-vuetify';
import { VBtn, VInput, VLabel } from 'vuetify/components';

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
  isFocused,
  computedLabel,
  persistentHint,
} = useVuetifyControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const clearValue = determineClearValue('');
</script>

<style scoped>
.signature-field {
  width: 100%;
  --signature-surface: rgb(var(--v-theme-surface));
  --signature-border: rgb(var(--v-theme-outline));
  --signature-active: rgb(var(--v-theme-primary));
  --signature-invalid: rgb(var(--v-theme-error));
}
</style>
