<template>
  <component
    :is="wrapper"
    v-bind="wrapperProps"
    :errors="errors"
    :class="$attrs.class"
    :style="$attrs.style"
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
            class="schedule-picker-input"
            ref="expression"
            :class="controlBinding?.styles.control.input"
            :autofocus="appliedOptions.focus"
            :placeholder="appliedOptions.placeholder ?? 'P1Y2M3DT4H5M6S'"
            v-bind="inputProps"
            :model-value="text"
            @update:model-value="change"
            @focus="handleFocus"
            @blur="handleBlur"
          />
          <SchedulePickerTrigger :disabled="!editable" :label="pickerLabel" />
        </ClearableField>
      </InputAdornmentFrame>
      <PopoverContent
        align="start"
        :side-offset="4"
        :collision-padding="8"
        class="schedule-picker-popover duration-popover"
        @close-auto-focus="focusAfterClear"
      >
        <div ref="selectLayer" />
        <DurationPicker :editor="editor" :widgets="pickerWidgets" :style="pickerViewportStyle">
          <template #select="mode">
            <Select :model-value="mode.value ?? ''" @update:model-value="mode.change">
              <SelectTrigger :id="mode.id" :aria-labelledby="mode.labelId">
                <SelectValue :placeholder="mode.placeholder" />
              </SelectTrigger>
              <SelectContent
                position="popper"
                :portal-to="selectLayer"
                @close-auto-focus="mode.closeAutoFocus"
              >
                <SelectItem
                  v-for="option in mode.options"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </template>
        </DurationPicker>
      </PopoverContent>
    </Popover>
    <datalist :id="suggestionsId">
      <option v-for="suggestion in suggestions" :key="suggestion" :value="suggestion" />
    </datalist>
  </component>
</template>

<script setup lang="ts">
import {
  DurationPicker,
  InputAdornmentFrame,
  useControlAppliedOptions,
  useControlOrCell,
  useControlOrCellWrapper,
  useDurationField,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { useTemplateRef } from 'vue';
import {
  ClearableField,
  ControlWrapper,
  ShadcnCellContent,
  determineClearValue,
  useShadcnCell,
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

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const { binding, controlBinding, control } = useControlOrCell(
  props,
  useShadcnControl,
  useShadcnCell,
);
const appliedOptions = useControlAppliedOptions({ control });
const { wrapper, wrapperProps } = useControlOrCellWrapper(
  props,
  { control: ControlWrapper, cell: ShadcnCellContent, compactTable: true },
  controlBinding,
  appliedOptions,
);
const { handleFocus, handleBlur, shadcnProps } = binding;
const { editor, inputProps, errors, suggestionsId } = useDurationField(
  control,
  appliedOptions,
  binding.handleChange,
  determineClearValue(''),
  () => shadcnProps('input'),
);
const {
  canClear,
  change,
  clear,
  clearLabel,
  editable,
  open,
  pickerLabel,
  suggestions,
  text,
  toggle,
} = editor;
const pickerWidgets = {
  input: Input,
  button: Button,
  cancelProps: { variant: 'outline', size: 'sm' },
  confirmProps: { size: 'sm' },
  removeProps: { variant: 'ghost', size: 'icon-sm' },
};
const { clearAndFocus, focusAfterClear } = usePickerClearFocus(open, canClear, clear);
const selectLayer = useTemplateRef<HTMLElement>('selectLayer');
const pickerViewportStyle = {
  maxBlockSize: 'calc(var(--reka-popover-content-available-height, 100dvh) - 2px)',
  overflowY: 'auto',
  overscrollBehavior: 'contain',
} as const;
</script>

<style src="./schedulePickerField.css" scoped></style>
<style scoped>
.duration-popover {
  --jsonforms-duration-color: var(--jsonforms-shadcn-text);
  --jsonforms-duration-surface: var(--jsonforms-shadcn-surface);
}
</style>
