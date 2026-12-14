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
          class="duration-field"
          :show="canClear"
          :clear-label="clearLabel"
          @clear="clearAndFocus"
        >
          <Input
            class="duration-input"
            :id="`${control.id}-input`"
            :class="controlBinding?.styles.control.input"
            :list="suggestionsId"
            :aria-invalid="!!errors"
            :disabled="!control.enabled"
            :readonly="control.readonly"
            :autofocus="appliedOptions.focus"
            :placeholder="appliedOptions.placeholder ?? 'P1Y2M3DT4H5M6S'"
            v-bind="shadcnProps('input')"
            :model-value="text"
            @update:model-value="change"
            @focus="handleFocus"
            @blur="handleBlur"
          />
          <PopoverTrigger as-child>
            <Button
              type="button"
              variant="ghost"
              class="duration-trigger"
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
        class="duration-popover"
        @close-auto-focus="focusAfterClear"
      >
        <DurationPicker :editor="editor" :widgets="pickerWidgets">
          <template #mode="mode">
            <Select :model-value="mode.value" @update:model-value="mode.change">
              <SelectTrigger :id="mode.id" :aria-labelledby="mode.labelId">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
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
  useDurationInput,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsCell,
  useJsonFormsControl,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, useId } from 'vue';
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
import { Popover, PopoverContent, PopoverTrigger } from '@jsonforms-vue-shadcn-ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@jsonforms-vue-shadcn-ui/select';
import { Clock3Icon } from '@lucide/vue';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const renderer = props as RendererProps<ControlElement>;
const controlBinding = props.asCell ? undefined : useShadcnControl(useJsonFormsControl(renderer));
const cellBinding = props.asCell ? useShadcnCell(useJsonFormsCell(renderer)) : undefined;
const binding = (cellBinding ?? controlBinding)!;
const control = (cellBinding?.cell ?? controlBinding?.control)!;
const appliedOptions = useControlAppliedOptions({ control });
const compact = computed(
  () => props.asCell || (props.uischema.label === false && props.uischema.options?.table === true),
);
const wrapper = computed(() => (compact.value ? ShadcnCellContent : ControlWrapper));
const wrapperProps = computed(() =>
  controlBinding && !compact.value
    ? {
        ...controlBinding.controlWrapper.value,
        styles: controlBinding.styles,
        appliedOptions: appliedOptions.value,
        isFocused: controlBinding.isFocused.value,
      }
    : {},
);
const { handleFocus, handleBlur, shadcnProps } = binding;
const editor = useDurationInput(
  control,
  appliedOptions,
  (value) => binding.handleChange(control.value.path, value),
  determineClearValue(''),
);
const {
  canClear,
  change,
  clear,
  clearLabel,
  editable,
  error,
  open,
  pickerLabel,
  suggestions,
  text,
  toggle,
} = editor;
const errors = computed(() => error.value || control.value.errors);
const suggestionsId = useId();
const pickerWidgets = {
  input: Input,
  button: Button,
  cancelProps: { variant: 'outline', size: 'sm' },
  confirmProps: { size: 'sm' },
};
let clearedPickerInput: HTMLInputElement | HTMLTextAreaElement | null = null;

function clearAndFocus(input: HTMLInputElement | HTMLTextAreaElement | null) {
  if (!canClear.value) return;
  if (open.value) clearedPickerInput = input;
  else input?.focus();
  clear();
}

function focusAfterClear(event: Event) {
  const target = clearedPickerInput;
  if (!target) return;
  clearedPickerInput = null;
  event.preventDefault();
  target.focus();
}
</script>

<style scoped>
.duration-field {
  position: relative;
}
.duration-input {
  padding-inline-start: 2.5rem;
}
.duration-trigger {
  position: absolute;
  inset-inline-start: 0.25rem;
  inset-block: 0;
  margin-block: auto;
  inline-size: 2rem;
  block-size: 2rem;
}
.duration-popover {
  width: auto;
  padding: 0;
  --jsonforms-duration-color: var(--jsonforms-shadcn-text);
  --jsonforms-duration-surface: var(--jsonforms-shadcn-surface);
}
</style>
