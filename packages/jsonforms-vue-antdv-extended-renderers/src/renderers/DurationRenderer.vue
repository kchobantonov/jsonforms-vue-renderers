<template>
  <component
    :is="wrapper"
    v-bind="wrapperProps"
    :errors="errors"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <InputAdornmentFrame family="antdv" :options="appliedOptions" :invalid="!!errors">
      <ClearableTextField :show="canClear" :clear-label="clearLabel" restore-focus @clear="clear">
        <Input
          :id="`${control.id}-input`"
          :class="controlBinding?.styles.control.input"
          :list="suggestionsId"
          :status="errors ? 'error' : undefined"
          :aria-invalid="!!errors"
          :disabled="!control.enabled"
          :readonly="control.readonly"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder ?? 'P1Y2M3DT4H5M6S'"
          v-bind="antdvProps('Input')"
          :allow-clear="false"
          :value="text"
          @update:value="change"
          @focus="handleFocus"
          @blur="handleBlur"
        >
          <template #prefix>
            <Popover :open="open" trigger="click" placement="bottomLeft" @update:open="toggle">
              <template #content>
                <DurationPicker :editor="editor" :widgets="pickerWidgets">
                  <template #mode="mode">
                    <Select
                      :id="mode.id"
                      :aria-labelledby="mode.labelId"
                      :value="mode.value"
                      :options="mode.options"
                      :get-popup-container="(trigger) => trigger.parentElement ?? trigger"
                      @update:value="mode.change"
                    />
                  </template>
                </DurationPicker>
              </template>
              <Button type="text" size="small" :disabled="!editable" :aria-label="pickerLabel">
                <span aria-hidden="true">◷</span>
              </Button>
            </Popover>
          </template>
        </Input>
      </ClearableTextField>
    </InputAdornmentFrame>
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
import { Button, Input, Popover, Select } from 'ant-design-vue';
import {
  AntdvCellContent,
  ClearableTextField,
  ControlWrapper,
  determineClearValue,
  useAntdvCell,
  useAntdvControl,
} from '@chobantonov/jsonforms-vue-antdv-renderers';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const renderer = props as RendererProps<ControlElement>;
const controlBinding = props.asCell ? undefined : useAntdvControl(useJsonFormsControl(renderer));
const cellBinding = props.asCell ? useAntdvCell(useJsonFormsCell(renderer)) : undefined;
const binding = (cellBinding ?? controlBinding)!;
const control = (cellBinding?.cell ?? controlBinding?.control)!;
const appliedOptions = useControlAppliedOptions({ control });
const compact = computed(
  () => props.asCell || (props.uischema.label === false && props.uischema.options?.table === true),
);
const wrapper = computed(() => (compact.value ? AntdvCellContent : ControlWrapper));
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
const { handleFocus, handleBlur, antdvProps } = binding;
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
  inputModel: 'value' as const,
  inputProps: { size: 'small' },
  button: Button,
  cancelProps: { type: 'default', size: 'small' },
  confirmProps: { type: 'primary', size: 'small' },
};
</script>
