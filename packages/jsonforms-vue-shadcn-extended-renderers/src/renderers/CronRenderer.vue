<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :errors="errors"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <Popover :open="open" @update:open="toggle">
      <InputAdornmentFrame family="shadcn" :options="appliedOptions" :invalid="!!errors">
        <ClearableField
          class="cron-field"
          :show="canClear"
          :clear-label="clearLabel"
          @clear="clearAndFocus"
        >
          <Input
            :id="`${control.id}-input`"
            :class="styles.control.input"
            class="cron-input"
            :disabled="!control.enabled"
            :readonly="control.readonly"
            :autofocus="appliedOptions.focus"
            :placeholder="appliedOptions.placeholder ?? '0 0/15 * * * *'"
            :required="control.required"
            :aria-invalid="!!errors"
            v-bind="shadcnProps('input')"
            :model-value="text"
            @update:model-value="change(String($event ?? ''))"
            @focus="handleFocus"
            @blur="blur"
          />
          <PopoverTrigger as-child>
            <Button
              type="button"
              variant="ghost"
              class="cron-trigger"
              size="icon"
              :disabled="!editable"
              :aria-label="pickerLabel"
            >
              <Clock3Icon aria-hidden="true" />
            </Button>
          </PopoverTrigger>
        </ClearableField>
      </InputAdornmentFrame>
      <PopoverContent
        align="start"
        :side-offset="4"
        class="cron-popover"
        @close-auto-focus="focusAfterClear"
      >
        <CronPicker :editor="editor" />
      </PopoverContent>
    </Popover>
  </ControlWrapper>
</template>

<script setup lang="ts">
import {
  CronPicker,
  InputAdornmentFrame,
  useCronInput,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  ClearableField,
  ControlWrapper,
  useShadcnControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@jsonforms-vue-shadcn-ui/popover';
import { Clock3Icon } from '@lucide/vue';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const binding = useJsonFormsControl(props as RendererProps<ControlElement>);
const { control, controlWrapper, styles, appliedOptions, shadcnProps, handleFocus, handleBlur } =
  useShadcnControl(binding);
const editor = useCronInput(control, appliedOptions, (value) =>
  binding.handleChange(control.value.path, value),
);
const { canClear, clearLabel, clear, text, open, toggle, editable, pickerLabel, change } = editor;
const errors = computed(() => control.value.errors || editor.error.value);
let clearedInput: HTMLInputElement | HTMLTextAreaElement | null = null;

function clearAndFocus(input: HTMLInputElement | HTMLTextAreaElement | null) {
  if (open.value) clearedInput = input;
  else input?.focus();
  clear();
}

function focusAfterClear(event: Event) {
  if (!clearedInput) return;
  event.preventDefault();
  clearedInput.focus();
  clearedInput = null;
}

function blur() {
  editor.flush();
  handleBlur();
}
</script>

<style scoped>
.cron-field {
  position: relative;
}
.cron-input {
  padding-inline-start: 2.5rem;
}
.cron-trigger {
  position: absolute;
  inset-inline-start: 0.25rem;
  inset-block: 0;
  margin-block: auto;
  inline-size: 2rem;
  block-size: 2rem;
}
.cron-popover {
  width: auto;
  padding: 0;
}
</style>
