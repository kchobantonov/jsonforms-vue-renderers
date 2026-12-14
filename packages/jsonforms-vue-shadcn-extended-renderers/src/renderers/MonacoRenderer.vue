<template>
  <ControlWrapper v-bind="editorWrapper" :styles="styles" :applied-options="appliedOptions">
    <MonacoEditor
      v-bind="monacoOptions"
      :id="`${control.id}-input`"
      :label="editorWrapper.computedLabel"
      class="jsonforms-shadcn-monaco"
      :model-value="editorValue"
      :language="language"
      :disabled="!control.enabled"
      :readonly="control.readonly"
      :invalid="!!editorWrapper.errors"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :json-schema="editorSchema"
      :diagnostics-target="diagnosticsTarget"
      @update:model-value="updateValue"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { MonacoEditor, useMonacoControl } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper, useShadcnControl } from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { computed } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  onChange,
  handleChange,
  handleFocus,
  handleBlur,
} = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const editor = useMonacoControl(control, handleChange, onChange);
const { language, editorValue, editorSchema, diagnosticsTarget, monacoOptions, updateValue } =
  editor;
const editorWrapper = computed(() => ({
  ...controlWrapper.value,
  errors: editor.draftMessage.value || controlWrapper.value.errors,
}));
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
