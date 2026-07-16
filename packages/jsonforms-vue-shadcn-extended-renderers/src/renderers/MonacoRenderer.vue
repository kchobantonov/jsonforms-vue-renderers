<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <MonacoEditor
      :id="`${control.id}-input`"
      class="jsonforms-shadcn-monaco"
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
import { ControlWrapper, useShadcnControl } from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { computed } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const jsonforms = useJsonForms();
const { control, controlWrapper, styles, appliedOptions, onChange, handleFocus, handleBlur } =
  useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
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
.jsonforms-shadcn-monaco {
  --jsonforms-monaco-border: var(--jsonforms-shadcn-border, #cbd5e1);
  --jsonforms-monaco-error: var(--jsonforms-shadcn-danger, #dc2626);
  --jsonforms-monaco-focus: var(--jsonforms-shadcn-primary, #2563eb);
  --jsonforms-monaco-radius: calc(var(--radius, 0.5rem) - 2px);
  --jsonforms-monaco-background: var(--jsonforms-shadcn-field-background, Canvas);
  --jsonforms-monaco-foreground: var(--jsonforms-shadcn-foreground, CanvasText);
  --jsonforms-monaco-button-background: var(--jsonforms-shadcn-button-background, Canvas);
  --jsonforms-monaco-button-hover-background: var(--jsonforms-shadcn-muted-background, #f1f5f9);
}
</style>
