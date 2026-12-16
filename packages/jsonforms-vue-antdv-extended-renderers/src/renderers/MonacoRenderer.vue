<template>
  <ControlWrapper v-bind="editorWrapper" :styles="styles" :applied-options="appliedOptions">
    <MonacoEditor
      v-bind="inputProps"
      :id="`${control.id}-input`"
      :label="editorWrapper.computedLabel"
      class="jsonforms-antdv-monaco"
      :invalid="!!editorWrapper.errors"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      @update:model-value="updateValue"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <template #maximize="{ label, disabled, maximized, toggle }">
        <Button
          html-type="button"
          size="small"
          :aria-label="label"
          :title="label"
          :disabled="disabled"
          @mousedown.prevent
          @click="toggle"
        >
          <template #icon>
            <FullscreenExitOutlined v-if="maximized" aria-hidden="true" />
            <FullscreenOutlined v-else aria-hidden="true" />
          </template>
        </Button>
      </template>
    </MonacoEditor>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { MonacoEditor, useMonacoField } from '@chobantonov/jsonforms-vue-extended-renderers';
import { FullscreenExitOutlined, FullscreenOutlined } from '@ant-design/icons-vue';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper, useAntdvControl } from '@chobantonov/jsonforms-vue-antdv-renderers';
import { Button } from 'ant-design-vue';

const props = defineProps(rendererProps<ControlElement>());
const binding = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const { control, styles, appliedOptions, handleFocus, handleBlur } = binding;
const { inputProps, updateValue, editorWrapper } = useMonacoField(binding);
</script>

<style scoped>
.jsonforms-antdv-monaco {
  --jsonforms-monaco-border: light-dark(#d9d9d9, #424242);
  --jsonforms-monaco-error: #ff4d4f;
  --jsonforms-monaco-focus: #1677ff;
  --jsonforms-monaco-radius: 6px;
  --jsonforms-monaco-background: light-dark(#ffffff, #141414);
  --jsonforms-monaco-foreground: light-dark(rgb(0 0 0 / 88%), rgb(255 255 255 / 85%));
}
</style>
