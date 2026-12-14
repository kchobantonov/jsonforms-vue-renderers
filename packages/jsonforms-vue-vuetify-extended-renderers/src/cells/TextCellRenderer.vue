<template>
  <CellContent :errors="cell.errors">
    <VTextField
      :id="inputId(cell)"
      :disabled="isInputDisabled(cell)"
      :readonly="cell.readonly"
      :model-value="value"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      density="compact"
      hide-details
      v-bind="
        mergeProps(textInput, vuetifyProps('v-text-field'), password ? { type: 'password' } : {})
      "
      :clearable="false"
      @update:model-value="commitText($event ?? '')"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <template v-if="clearable && value" #clear="{ props: actions }">
        <TextClearButton
          :icon="vuetifyProps('v-text-field').clearIcon"
          compact
          @focus="actions.onFocus"
          @blur="actions.onBlur"
          @clear="clearText"
        />
      </template>
    </VTextField>
  </CellContent>
</template>
<script setup lang="ts">
import { computed, mergeProps } from 'vue';
import { useTextInput } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { VTextField } from 'vuetify/components';
import TextClearButton from '../components/TextClearButton.vue';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useVuetifyExtendedCell } from './common';
const props = defineProps(rendererProps<ControlElement>());
const {
  cell,
  appliedOptions,
  clearable,
  handleBlur,
  flushTextChange,
  handleFocus,
  onChange,
  pendingValue,
  vuetifyProps,
} = useVuetifyExtendedCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
  (v) => v ?? '',
  300,
);
const password = computed(
  () => cell.value.schema.format === 'password' || appliedOptions.value.format === 'password',
);
const {
  value,
  events: textInput,
  clearText,
  commitText,
} = useTextInput(cell, appliedOptions, flushTextChange, onChange, undefined, pendingValue);
</script>
