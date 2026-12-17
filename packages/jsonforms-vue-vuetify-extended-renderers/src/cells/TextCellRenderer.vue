<template>
  <CellContent :errors="errors" :error-id="errorId">
    <component
      :is="editor"
      :id="inputId(cell)"
      :model-value="value"
      :autofocus="appliedOptions.focus"
      :placeholder="placeholder"
      density="compact"
      hide-details
      v-bind="fieldProps(editorProps)"
      :clearable="false"
      @update:model-value="commitText($event ?? '')"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <template v-if="clearable && editable && value" #clear="{ props: actions }">
        <TextClearButton
          :icon="editorProps.clearIcon"
          compact
          @focus="actions.onFocus"
          @blur="actions.onBlur"
          @clear="clearText"
        />
      </template>
    </component>
  </CellContent>
</template>
<script setup lang="ts">
import { useTextCellInput } from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { VCombobox, VTextField } from 'vuetify/components';
import TextClearButton from '../components/TextClearButton.vue';
import CellContent from './CellContent.vue';
import { inputId, useVuetifyExtendedCell } from './common';
const props = defineProps({ ...rendererProps<ControlElement>(), errors: String });
const binding = useVuetifyExtendedCell(
  useJsonFormsCell(props as RendererProps<ControlElement>),
  (v) => v ?? '',
  300,
);
const { cell, appliedOptions, clearable, handleFocus, handleBlur, vuetifyProps } = binding;
const {
  value,
  clearText,
  commitText,
  fieldProps,
  errorId,
  suggestions,
  errors,
  placeholder,
  editable,
} = useTextCellInput(binding, (suggestions) =>
  vuetifyProps(suggestions ? 'v-combobox' : 'v-text-field'),
);
const editor = computed(() => (suggestions.value ? VCombobox : VTextField));
const editorProps = computed(() =>
  suggestions.value
    ? { items: suggestions.value, hideNoData: true, ...vuetifyProps('v-combobox') }
    : vuetifyProps('v-text-field'),
);
</script>
