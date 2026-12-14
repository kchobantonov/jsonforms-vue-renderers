<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :errors="errors"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <InputAdornmentFrame family="antdv" :options="appliedOptions" :invalid="!!errors">
      <ClearableTextField :show="canClear" :clear-label="clearLabel" restore-focus @clear="clear">
        <Input
          :id="`${control.id}-input`"
          :class="styles.control.input"
          :disabled="!control.enabled"
          :readonly="control.readonly"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder ?? '0 0/15 * * * *'"
          :required="control.required"
          :aria-invalid="!!errors"
          v-bind="antdvProps('Input')"
          :status="errors ? 'error' : undefined"
          :allow-clear="false"
          :value="text"
          @update:value="change"
          @focus="handleFocus"
          @blur="blur"
        >
          <template #prefix>
            <Popover :open="open" trigger="click" placement="bottomLeft" @update:open="toggle">
              <template #content><CronPicker :editor="editor" /></template>
              <Button type="text" size="small" :disabled="!editable" :aria-label="pickerLabel">
                <span aria-hidden="true">◷</span>
              </Button>
            </Popover>
          </template>
        </Input>
      </ClearableTextField>
    </InputAdornmentFrame>
  </ControlWrapper>
</template>

<script setup lang="ts">
import {
  ClearableTextField,
  ControlWrapper,
  useAntdvControl,
} from '@chobantonov/jsonforms-vue-antdv-renderers';
import {
  CronPicker,
  InputAdornmentFrame,
  useCronInput,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Button, Input, Popover } from 'ant-design-vue';
import { computed } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const binding = useJsonFormsControl(props as RendererProps<ControlElement>);
const { control, controlWrapper, styles, appliedOptions, antdvProps, handleFocus, handleBlur } =
  useAntdvControl(binding);
const editor = useCronInput(control, appliedOptions, (value) =>
  binding.handleChange(control.value.path, value),
);
const { canClear, clearLabel, clear, text, open, toggle, editable, pickerLabel, change } = editor;
const errors = computed(() => control.value.errors || editor.error.value);

function blur() {
  editor.flush();
  handleBlur();
}
</script>
