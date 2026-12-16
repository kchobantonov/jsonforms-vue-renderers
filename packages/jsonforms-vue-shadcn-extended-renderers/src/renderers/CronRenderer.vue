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
          class="schedule-picker-field"
          :show="canClear"
          :clear-label="clearLabel"
          @clear="clearAndFocus"
        >
          <Input
            ref="expression"
            :class="styles.control.input"
            class="schedule-picker-input"
            :autofocus="appliedOptions.focus"
            :placeholder="appliedOptions.placeholder ?? '0 0/15 * * * *'"
            :required="control.required"
            v-bind="inputProps"
            :model-value="text"
            @update:model-value="change(String($event ?? ''))"
            @focus="handleFocus"
            @blur="blur"
          />
          <SchedulePickerTrigger :disabled="!editable" :label="pickerLabel" />
        </ClearableField>
      </InputAdornmentFrame>
      <PopoverContent
        align="start"
        :side-offset="4"
        class="schedule-picker-popover"
        @close-auto-focus="focusAfterClear"
      >
        <CronPicker :editor="editor" :widgets="pickerWidgets">
          <template #period="period">
            <Select
              :model-value="period.value ?? ''"
              :disabled="period.disabled"
              @update:model-value="period.change"
            >
              <SelectTrigger :id="period.id" :aria-labelledby="period.labelId">
                <SelectValue :placeholder="period.placeholder" />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem
                  v-for="option in period.options"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </template>
          <template #choices="row">
            <ClearableField
              :show="row.canReset"
              :clear-label="row.resetLabel"
              select
              @clear="row.reset"
            >
              <Select
                :model-value="row.selected"
                :disabled="row.disabled"
                multiple
                @update:model-value="row.change"
              >
                <SelectTrigger :id="row.id" :aria-labelledby="row.labelId">
                  <SelectValue :placeholder="row.every" />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem
                    v-for="option in row.choices"
                    :key="option.value"
                    :value="option.value"
                  >
                    {{ option.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </ClearableField>
          </template>
        </CronPicker>
      </PopoverContent>
    </Popover>
  </ControlWrapper>
</template>

<script setup lang="ts">
import {
  CronPicker,
  InputAdornmentFrame,
  useCronField,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  ClearableField,
  ControlWrapper,
  useShadcnControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { Popover, PopoverContent } from '@jsonforms-vue-shadcn-ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@jsonforms-vue-shadcn-ui/select';
import { usePickerClearFocus } from '../util/usePickerClearFocus';
import SchedulePickerTrigger from '../components/SchedulePickerTrigger.vue';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';

const props = defineProps(rendererProps<ControlElement>());
const binding = useJsonFormsControl(props as RendererProps<ControlElement>);
const { control, controlWrapper, styles, appliedOptions, shadcnProps, handleFocus, handleBlur } =
  useShadcnControl(binding);
const { editor, inputProps, errors, blur } = useCronField(
  control,
  appliedOptions,
  binding.handleChange,
  () => shadcnProps('input'),
  handleBlur,
);
const { canClear, clearLabel, clear, text, open, toggle, editable, pickerLabel, change } = editor;
const { clearAndFocus, focusAfterClear } = usePickerClearFocus(open, canClear, clear);
const pickerWidgets = {
  input: { component: Input, clearWrapper: ClearableField },
  button: Button,
  cancelProps: { type: 'button', variant: 'outline', size: 'sm' },
  confirmProps: { type: 'button', size: 'sm' },
};
</script>

<style src="./schedulePickerField.css" scoped></style>
