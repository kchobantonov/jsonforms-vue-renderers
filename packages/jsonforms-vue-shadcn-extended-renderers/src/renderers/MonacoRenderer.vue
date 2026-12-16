<template>
  <ControlWrapper v-bind="editorWrapper" :styles="styles" :applied-options="appliedOptions">
    <MonacoEditor
      v-bind="inputProps"
      :id="`${control.id}-input`"
      :label="editorWrapper.computedLabel"
      class="jsonforms-shadcn-monaco"
      :invalid="!!editorWrapper.errors"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      @update:model-value="updateValue"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <template #maximize="{ label, disabled, maximized, toggle }">
        <Button
          type="button"
          variant="outline"
          size="icon-xs"
          :aria-label="label"
          :title="label"
          :disabled="disabled"
          @mousedown.prevent
          @click="toggle"
        >
          <Minimize2Icon v-if="maximized" aria-hidden="true" />
          <Maximize2Icon v-else aria-hidden="true" />
        </Button>
      </template>
    </MonacoEditor>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { MonacoEditor, useMonacoField } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper, useShadcnControl } from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Maximize2Icon, Minimize2Icon } from '@lucide/vue';

const props = defineProps(rendererProps<ControlElement>());
const binding = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const { control, styles, appliedOptions, handleFocus, handleBlur } = binding;
const { inputProps, updateValue, editorWrapper } = useMonacoField(binding);
</script>

<style scoped>
.jsonforms-shadcn-monaco {
  --jsonforms-monaco-border: var(--jsonforms-shadcn-border, #cbd5e1);
  --jsonforms-monaco-error: var(--jsonforms-shadcn-danger, #dc2626);
  --jsonforms-monaco-focus: var(--jsonforms-shadcn-primary, #2563eb);
  --jsonforms-monaco-radius: calc(var(--radius, 0.5rem) - 2px);
  --jsonforms-monaco-background: var(--jsonforms-shadcn-field-background, Canvas);
  --jsonforms-monaco-foreground: var(--jsonforms-shadcn-foreground, CanvasText);
}
</style>
