<template>
  <component
    :is="wrapper"
    v-bind="wrapperProps"
    :errors="errors"
    :error-id="cellErrorId"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <InputAdornmentFrame family="shadcn" :options="appliedOptions" :invalid="!!errors">
      <div class="flex items-center gap-1">
        <ClearableField
          class="jsonforms-shadcn-number"
          :class="{ 'jsonforms-shadcn-number-steppable': editable }"
          :show="editable && clearable && control.data != null"
          @clear="clearAndFocus"
        >
          <Input
            ref="input"
            :id="inputId(control)"
            :class="controlBinding?.styles.control.input"
            :autofocus="appliedOptions.focus"
            :placeholder="appliedOptions.placeholder"
            v-bind="shadcnProps('NumberInput')"
            :disabled="disabled"
            :readonly="readonly"
            type="text"
            role="spinbutton"
            :inputmode="integer ? 'numeric' : 'decimal'"
            :aria-invalid="!!errors"
            :aria-describedby="
              storedValue.describedBy(
                shadcnProps('NumberInput')['aria-describedby'],
                cellErrorId,
                errors && !asCell ? control.id + '-error' : undefined,
              )
            "
            :aria-label="
              shadcnProps('NumberInput')['aria-label'] ??
              cellLabel ??
              (appliedOptions.hideLabel ? controlBinding?.control.value.label : undefined)
            "
            :aria-required="controlBinding?.controlWrapper.value.required"
            :aria-valuenow="valueNow"
            :aria-valuetext="error ? text : undefined"
            :data-step-diagnostic="step.invalid ? 'invalid-step' : undefined"
            :value="text"
            @input="change(($event.target as HTMLInputElement).value)"
            @keydown.up.prevent="stepBy(1)"
            @keydown.down.prevent="stepBy(-1)"
            @focus="handleFocus"
            @blur="handleBlur"
          />
          <template #after>
            <div v-if="editable" class="jsonforms-shadcn-steps">
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Increase value"
                @mousedown.prevent
                @click="stepBy(1)"
                ><ChevronUpIcon aria-hidden="true"
              /></Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Decrease value"
                @mousedown.prevent
                @click="stepBy(-1)"
                ><ChevronDownIcon aria-hidden="true"
              /></Button>
            </div>
          </template>
        </ClearableField>
        <ActionTooltip
          v-if="storedValue.display.value !== undefined"
          :label="storedValue.display.value"
        >
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            :aria-label="storedValue.label.value"
            :aria-describedby="storedValue.id"
            ><InfoIcon aria-hidden="true"
          /></Button>
        </ActionTooltip>
        <span v-if="storedValue.display.value !== undefined" :id="storedValue.id" hidden>
          {{ storedValue.label.value }} {{ storedValue.display.value }}
        </span>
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
import { type ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { ChevronDownIcon, ChevronUpIcon, InfoIcon } from '@lucide/vue';
import ActionTooltip from '../components/ActionTooltip.vue';
import CellContent from '../cells/CellContent.vue';
import { useShadcnCell } from '../cells/common';
import { useTemplateRef } from 'vue';
import { determineClearValue, useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import ClearableField from './ClearableField.vue';
import { inputId } from './common';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const { binding, controlBinding, control } = useControlOrCell(
  props,
  useShadcnControl,
  useShadcnCell,
);
const { wrapper, wrapperProps } = useControlOrCellWrapper(
  props,
  { control: ControlWrapper, cell: CellContent, passFocus: false },
  controlBinding,
  binding.appliedOptions,
);
const { clearable, appliedOptions, shadcnProps, onChange, handleFocus, handleBlur } = binding;
const input = useTemplateRef<InstanceType<typeof Input>>('input');
const {
  text,
  error,
  errors,
  cellErrorId,
  cellLabel,
  integer,
  editable,
  disabled,
  readonly,
  valueNow,
  step,
  change,
  stepBy,
  clear,
  storedValue,
} = useNumberControlInput(
  control,
  appliedOptions,
  onChange,
  determineClearValue(0),
  () => props.asCell,
  () => shadcnProps('NumberInput'),
);

function clearAndFocus() {
  (input.value?.$el as HTMLInputElement | undefined)?.focus();
  clear();
}
</script>

<style scoped>
.jsonforms-shadcn-number-steppable :deep(input) {
  padding-inline-end: 3rem;
}
.jsonforms-shadcn-number-steppable :deep(.jsonforms-shadcn-clear-button) {
  inset-inline-end: 1.65rem;
}
.jsonforms-shadcn-steps {
  position: absolute;
  inset-inline-end: 0.25rem;
  inset-block-start: 50%;
  transform: translateY(-50%);
  display: grid;
  opacity: 0;
}
.jsonforms-shadcn-steps button {
  inline-size: 1.25rem;
  block-size: 0.95rem;
}
.jsonforms-shadcn-number:hover .jsonforms-shadcn-steps,
.jsonforms-shadcn-number:focus-within .jsonforms-shadcn-steps {
  opacity: 1;
}
@media (hover: none) {
  .jsonforms-shadcn-steps {
    opacity: 1;
  }
}
</style>
