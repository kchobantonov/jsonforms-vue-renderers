<template>
  <component
    :is="wrapper"
    v-bind="wrapperProps"
    :errors="errors"
    :error-id="cellErrorId"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <InputAdornmentFrame family="antdv" :options="appliedOptions" :invalid="!!errors">
      <div ref="field" class="jsonforms-antdv-number" data-jsonforms-clearable>
        <InputNumber
          :id="inputId(control)"
          :class="controlBinding?.styles.control.input"
          :autofocus="appliedOptions.focus"
          :placeholder="appliedOptions.placeholder"
          :aria-label="
            cellLabel ??
            (appliedOptions.hideLabel ? controlBinding?.control.value.label : undefined)
          "
          :aria-required="controlBinding?.controlWrapper.value.required"
          :aria-invalid="!!errors"
          :data-step-diagnostic="step.invalid ? 'invalid-step' : undefined"
          :status="errors ? 'error' : undefined"
          v-bind="antdvProps('InputNumber')"
          :aria-describedby="
            storedValue.describedBy(antdvProps('InputNumber')['aria-describedby'], cellErrorId)
          "
          :disabled="disabled"
          :readonly="readonly"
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
        >
          <template v-if="storedValue.display.value !== undefined" #addonBefore>
            <Tooltip :title="storedValue.display.value" :trigger="['hover', 'focus']">
              <Button
                type="text"
                size="small"
                html-type="button"
                :aria-label="storedValue.label.value"
                :aria-describedby="storedValue.id"
              >
                <template #icon><InfoCircleOutlined aria-hidden="true" /></template>
              </Button>
            </Tooltip>
          </template>
        </InputNumber>
        <span v-if="storedValue.display.value !== undefined" :id="storedValue.id" hidden>
          {{ storedValue.label.value }} {{ storedValue.display.value }}
        </span>
        <Button
          v-if="editable && clearable && control.data != null"
          data-jsonforms-text-clear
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
import {
  useControlOrCell,
  useControlOrCellWrapper,
  useNumberControlInput,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { CloseCircleFilled, InfoCircleOutlined } from '@ant-design/icons-vue';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useTranslator } from '@jsonforms/vue';
import { Button, InputNumber, Tooltip } from 'ant-design-vue';
import CellContent from '../cells/CellContent.vue';
import { useAntdvCell } from '../cells/common';
import { ref } from 'vue';
import { determineClearValue, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { inputId } from './common';

defineOptions({ inheritAttrs: false });
const t = useTranslator();
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const { binding, controlBinding, control } = useControlOrCell(props, useAntdvControl, useAntdvCell);
const { wrapper, wrapperProps } = useControlOrCellWrapper(
  props,
  { control: ControlWrapper, cell: CellContent, passFocus: false },
  controlBinding,
  binding.appliedOptions,
);
const { clearable, appliedOptions, antdvProps, onChange, handleFocus, handleBlur } = binding;
const field = ref<HTMLDivElement>();
const {
  text,
  errors,
  cellErrorId,
  cellLabel,
  editable,
  disabled,
  readonly,
  step,
  change,
  stepBy: moveStep,
  clear,
  storedValue,
} = useNumberControlInput(
  control,
  appliedOptions,
  onChange,
  determineClearValue(0),
  () => props.asCell,
  () => antdvProps('InputNumber'),
);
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
