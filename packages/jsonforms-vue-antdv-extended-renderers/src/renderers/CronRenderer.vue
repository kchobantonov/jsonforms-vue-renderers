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
          ref="expression"
          :class="styles.control.input"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder ?? '0 0/15 * * * *'"
          :required="control.required"
          v-bind="inputProps"
          :status="errors ? 'error' : undefined"
          :allow-clear="false"
          :value="text"
          @update:value="change"
          @focus="handleFocus"
          @blur="blur"
        >
          <template #prefix>
            <Popover :open="open" trigger="click" placement="bottomLeft" @update:open="toggle">
              <template #content>
                <CronPicker :editor="editor" :widgets="pickerWidgets">
                  <template #period="period">
                    <Select
                      :id="period.id"
                      :aria-labelledby="period.labelId"
                      :value="period.value"
                      :options="period.options"
                      :placeholder="period.placeholder"
                      :disabled="period.disabled"
                      :get-popup-container="cronPopupContainer"
                      @update:value="period.change"
                    />
                  </template>
                  <template #choices="row">
                    <ClearableTextField
                      :show="row.canReset"
                      :clear-label="row.resetLabel"
                      trailing-icon
                      restore-focus
                      @clear="row.reset"
                    >
                      <Select
                        :id="row.id"
                        :aria-labelledby="row.labelId"
                        :value="row.selected"
                        :options="row.choices"
                        :placeholder="row.every"
                        :disabled="row.disabled"
                        :get-popup-container="cronPopupContainer"
                        style="inline-size: 100%"
                        mode="multiple"
                        max-tag-count="responsive"
                        @update:value="row.change"
                      />
                    </ClearableTextField>
                  </template>
                </CronPicker>
              </template>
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
  useCronField,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { Button, Input, Popover, Select } from 'ant-design-vue';

const props = defineProps(rendererProps<ControlElement>());
const binding = useJsonFormsControl(props as RendererProps<ControlElement>);
const { control, controlWrapper, styles, appliedOptions, antdvProps, handleFocus, handleBlur } =
  useAntdvControl(binding);
const { editor, inputProps, errors, blur } = useCronField(
  control,
  appliedOptions,
  binding.handleChange,
  () => antdvProps('Input'),
  handleBlur,
);
const { canClear, clearLabel, clear, text, open, toggle, editable, pickerLabel, change } = editor;
const pickerWidgets = {
  input: {
    component: Input,
    model: 'value' as const,
    props: { size: 'small' },
    errorProps: { status: 'error' },
    clearWrapper: ClearableTextField,
  },
  button: Button,
  cancelProps: { type: 'default', size: 'small' },
  confirmProps: { type: 'primary', size: 'small' },
};

function cronPopupContainer(trigger: HTMLElement) {
  return trigger.closest<HTMLElement>('.ant-popover') ?? trigger.parentElement ?? trigger;
}
</script>
