<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :is-focused="isFocused"
    :applied-options="appliedOptions"
  >
    <MonacoEditor
      :id="`${control.id}-input`"
      class="jsonforms-primevue-monaco"
      :model-value="editorValue"
      :language="language"
      :disabled="!control.enabled"
      :readonly="control.readonly"
      :invalid="!!control.errors"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      v-bind="monacoOptions"
      @update:model-value="updateValue"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import {
  MonacoEditor,
  fromMonacoEditorValue,
  resolveMonacoLanguage,
  resolveMonacoOptions,
  toMonacoEditorValue,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonForms,
  useJsonFormsControl,
  type RendererProps,
} from '@jsonforms/vue';
import { ControlWrapper, usePrimeVueControl } from '@chobantonov/jsonforms-vue-primevue-renderers';
import { computed } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const jsonforms = useJsonForms();
const {
  control,
  controlWrapper,
  styles,
  isFocused,
  appliedOptions,
  onChange,
  handleFocus,
  handleBlur,
} = usePrimeVueControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const language = computed(() =>
  resolveMonacoLanguage(control.value.uischema.options, jsonforms.core?.data),
);
const convertJson = computed(() => control.value.uischema.options?.convertJson === true);
const editorValue = computed(() =>
  toMonacoEditorValue(control.value.data, language.value, convertJson.value),
);
const monacoOptions = computed(() => resolveMonacoOptions(control.value.uischema.options));
const updateValue = (value: string) => {
  const next = fromMonacoEditorValue(value, language.value, convertJson.value);
  if (next.valid) onChange(next.value);
};
</script>

<style scoped>
.jsonforms-primevue-monaco {
  --jsonforms-monaco-border: var(--p-form-field-border-color, #cbd5e1);
  --jsonforms-monaco-error: var(--p-form-field-invalid-border-color, #ef4444);
  --jsonforms-monaco-focus: var(--p-form-field-focus-border-color, var(--p-primary-color, #3b82f6));
  --jsonforms-monaco-radius: var(--p-form-field-border-radius, 6px);
  --jsonforms-monaco-background: var(--p-form-field-background, Canvas);
  --jsonforms-monaco-foreground: var(--p-form-field-color, CanvasText);
  --jsonforms-monaco-button-background: var(--p-button-secondary-background, Canvas);
  --jsonforms-monaco-button-hover-background: var(--p-button-secondary-hover-background, #f1f5f9);
}
</style>
