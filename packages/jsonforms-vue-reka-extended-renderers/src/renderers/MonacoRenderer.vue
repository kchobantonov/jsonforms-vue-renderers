<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <MonacoEditor
      :id="`${control.id}-input`"
      class="jsonforms-reka-monaco"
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
import { ControlWrapper, useRekaControl } from '@chobantonov/jsonforms-vue-reka-renderers';
import { computed } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const jsonforms = useJsonForms();
const { control, controlWrapper, styles, appliedOptions, onChange, handleFocus, handleBlur } =
  useRekaControl(useJsonFormsControl(props as RendererProps<ControlElement>));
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
.jsonforms-reka-monaco {
  --jsonforms-monaco-border: var(--jsonforms-reka-border, #cbd5e1);
  --jsonforms-monaco-error: var(--jsonforms-reka-danger, #dc2626);
  --jsonforms-monaco-focus: var(--jsonforms-reka-primary, #2563eb);
  --jsonforms-monaco-radius: 0.375rem;
  --jsonforms-monaco-background: var(--jsonforms-reka-field-background, Canvas);
  --jsonforms-monaco-foreground: var(--jsonforms-reka-foreground, CanvasText);
  --jsonforms-monaco-button-background: var(--jsonforms-reka-button-background, Canvas);
  --jsonforms-monaco-button-hover-background: var(--jsonforms-reka-muted-background, #f1f5f9);
}
</style>
