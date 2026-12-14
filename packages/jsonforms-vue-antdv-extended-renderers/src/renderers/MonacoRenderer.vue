<template>
  <ControlWrapper v-bind="editorWrapper" :styles="styles" :applied-options="appliedOptions">
    <MonacoEditor
      v-bind="monacoOptions"
      :id="`${control.id}-input`"
      :label="editorWrapper.computedLabel"
      class="jsonforms-antdv-monaco"
      :model-value="editorValue"
      :language="language"
      :disabled="!control.enabled"
      :readonly="control.readonly"
      :invalid="!!editorWrapper.errors"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :json-schema="draftSchema"
      :diagnostics-target="diagnosticsTarget"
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
  resolveMonacoDiagnosticsTarget,
  resolveMonacoOptions,
  toMonacoEditorValue,
  useMixedJsonDraft,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonForms,
  useJsonFormsControl,
  type RendererProps,
} from '@jsonforms/vue';
import { ControlWrapper, useAntdvControl } from '@chobantonov/jsonforms-vue-antdv-renderers';
import { computed } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const jsonforms = useJsonForms();
const {
  control,
  controlWrapper,
  styles,
  appliedOptions,
  onChange,
  handleChange,
  handleFocus,
  handleBlur,
} = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const {
  active: wholeValue,
  text,
  message,
  schema: draftSchema,
  update,
} = useMixedJsonDraft(control, handleChange);
const editorWrapper = computed(() => ({
  ...controlWrapper.value,
  errors: message.value || controlWrapper.value.errors,
}));
const language = computed(() =>
  wholeValue.value
    ? 'json'
    : resolveMonacoLanguage(control.value.uischema.options, jsonforms.core?.data),
);
const convertJson = computed(() => control.value.uischema.options?.convertJson === true);
const diagnosticsTarget = computed(() =>
  resolveMonacoDiagnosticsTarget(control.value, convertJson.value, wholeValue.value),
);
const editorValue = computed(() =>
  wholeValue.value
    ? text.value
    : toMonacoEditorValue(control.value.data, language.value, convertJson.value),
);
const monacoOptions = computed(() => resolveMonacoOptions(control.value.uischema.options));
const updateValue = (value: string) => {
  if (wholeValue.value) return update(value);
  const next = fromMonacoEditorValue(value, language.value, convertJson.value);
  if (next.valid) onChange(next.value);
};
</script>

<style scoped>
.jsonforms-antdv-monaco {
  --jsonforms-monaco-border: light-dark(#d9d9d9, #424242);
  --jsonforms-monaco-error: #ff4d4f;
  --jsonforms-monaco-focus: #1677ff;
  --jsonforms-monaco-radius: 6px;
  --jsonforms-monaco-background: light-dark(#ffffff, #141414);
  --jsonforms-monaco-foreground: light-dark(rgb(0 0 0 / 88%), rgb(255 255 255 / 85%));
  --jsonforms-monaco-button-background: light-dark(#ffffff, #1f1f1f);
  --jsonforms-monaco-button-hover-background: light-dark(#f5f5f5, #303030);
}
</style>
