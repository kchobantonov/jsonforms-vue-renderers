<template>
  <component
    :is="wrapper"
    v-bind="wrapperProps"
    :errors="errors"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <InputAdornmentFrame family="antdv" :options="appliedOptions" :invalid="!!errors">
      <div ref="field" class="jsonforms-antdv-number">
        <InputNumber
          :id="inputId(control)"
          :class="controlBinding?.styles.control.input"
          :disabled="!control.enabled"
          :readonly="control.readonly"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder"
          :aria-label="appliedOptions.hideLabel ? controlBinding?.control.value.label : undefined"
          :aria-required="controlBinding?.controlWrapper.value.required"
          :aria-invalid="!!errors"
          :data-step-diagnostic="step.invalid ? 'invalid-step' : undefined"
          :status="errors ? 'error' : undefined"
          v-bind="antdvProps('InputNumber')"
          string-mode
          :precision="undefined"
          :value="text"
          :step="step.value"
          :formatter="formatInput"
          style="width: 100%"
          @input="change"
          @step="stepBy"
          @focus="handleFocus"
          @blur="handleBlur"
        />
        <Button
          v-if="editable && clearable && control.data != null"
          class="jsonforms-antdv-number-clear"
          size="small"
          type="text"
          html-type="button"
          :aria-label="t('control.clearValue', 'Clear value')"
          @mousedown.prevent
          @click="clearAndFocus"
        >
          <template #icon><CloseCircleFilled aria-hidden="true" /></template>
        </Button>
      </div>
    </InputAdornmentFrame>
  </component>
</template>

<script setup lang="ts">
import { InputAdornmentFrame } from '@chobantonov/jsonforms-vue-extended-renderers';
import { useNumericInput } from '@chobantonov/jsonforms-vue-renderer-common';
import { CloseCircleFilled } from '@ant-design/icons-vue';
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsCell,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { Button, InputNumber } from 'ant-design-vue';
import CellContent from '../cells/CellContent.vue';
import { useAntdvCell } from '../cells/common';
import { computed, ref } from 'vue';
import { determineClearValue, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId } from './common';

defineOptions({ inheritAttrs: false });
const t = useTranslator();
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const renderer = props as RendererProps<ControlElement>;
const controlBinding = props.asCell ? undefined : useAntdvControl(useJsonFormsControl(renderer));
const cellBinding = props.asCell ? useAntdvCell(useJsonFormsCell(renderer)) : undefined;
const binding = (cellBinding ?? controlBinding)!;
const control = (cellBinding?.cell ?? controlBinding?.control)!;
const wrapper = props.asCell ? CellContent : ControlWrapper;
const wrapperProps = computed(() =>
  controlBinding
    ? {
        ...controlBinding.controlWrapper.value,
        styles: controlBinding.styles,
        appliedOptions: controlBinding.appliedOptions.value,
      }
    : {},
);
const { clearable, appliedOptions, antdvProps, onChange, handleFocus, handleBlur } = binding;
const field = ref<HTMLDivElement>();
const integer = computed(() => control.value.schema.type === 'integer');
const {
  text,
  error,
  editable,
  step,
  change,
  stepBy: moveStep,
  clear,
} = useNumericInput(control, appliedOptions, integer, onChange, determineClearValue(0));
const errors = computed(() => error.value || control.value.errors);
const formatInput = (_value: unknown, info: { userTyping: boolean; input: string }) =>
  info.userTyping ? info.input : text.value;
const stepBy = (_value: unknown, info: { type: 'up' | 'down' }) =>
  moveStep(info.type === 'up' ? 1 : -1);

function clearAndFocus() {
  field.value?.querySelector('input')?.focus();
  clear();
}
</script>

<style scoped>
.jsonforms-antdv-number {
  position: relative;
}
.jsonforms-antdv-number :deep(input) {
  padding-inline-end: 3rem;
}
.jsonforms-antdv-number-clear {
  position: absolute;
  inset-inline-end: 1.55rem;
  inset-block-start: 50%;
  transform: translateY(-50%);
  opacity: 0;
}
.jsonforms-antdv-number:hover .jsonforms-antdv-number-clear,
.jsonforms-antdv-number:focus-within .jsonforms-antdv-number-clear {
  opacity: 1;
}
@media (hover: none) {
  .jsonforms-antdv-number-clear {
    opacity: 1;
  }
}
</style>
