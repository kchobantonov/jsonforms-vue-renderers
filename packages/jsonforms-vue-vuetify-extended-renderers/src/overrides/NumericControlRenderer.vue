<template>
  <component
    :is="wrapper"
    v-bind="wrapperProps"
    :errors="errors"
    :error-id="asCell ? cellErrorId : undefined"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <VTextField
      :id="`${control.id}-input`"
      :class="controlBinding?.styles.control.input"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :hint="controlBinding?.controlWrapper.value.description"
      :persistent-hint="controlBinding?.persistentHint()"
      :required="controlBinding?.controlWrapper.value.required"
      :density="asCell ? 'compact' : undefined"
      v-bind="presentation"
      :disabled="disabled"
      :readonly="readonly"
      type="text"
      :inputmode="integer ? 'numeric' : 'decimal'"
      :aria-invalid="!!errors"
      :data-step-diagnostic="step.invalid ? 'invalid-step' : undefined"
      :clearable="false"
      :model-value="text"
      @update:model-value="change($event ?? '')"
      @keydown.up.prevent="stepBy(1)"
      @keydown.down.prevent="stepBy(-1)"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <template v-if="startAdornments.length" #prepend-inner>
        <InputAdornmentGroup :entries="startAdornments" edge="start" />
        <VIcon v-if="fieldOptions.prependInnerIcon" :icon="fieldOptions.prependInnerIcon" />
      </template>
      <template #append-inner>
        <VTooltip
          v-if="storedValue.display.value !== undefined"
          :text="storedValue.display.value"
          open-on-focus
        >
          <template #activator="{ props: activator }">
            <VBtn
              v-bind="activator"
              type="button"
              variant="text"
              size="x-small"
              icon="mdi-information-outline"
              :aria-label="storedValue.label.value"
              :aria-describedby="storedValue.id"
            />
          </template>
        </VTooltip>
        <div v-if="editable" class="jsonforms-vuetify-steps">
          <VBtn
            type="button"
            variant="text"
            size="x-small"
            icon="mdi-chevron-up"
            aria-label="Increase value"
            @mousedown.prevent
            @click.stop="stepBy(1)"
          />
          <VBtn
            type="button"
            variant="text"
            size="x-small"
            icon="mdi-chevron-down"
            aria-label="Decrease value"
            @mousedown.prevent
            @click.stop="stepBy(-1)"
          />
        </div>
        <InputAdornmentGroup :entries="endAdornments" edge="end" />
      </template>
      <template v-if="editable && clearable && text !== ''" #clear="{ props: actions }">
        <TextClearButton
          :icon="fieldOptions.clearIcon"
          compact
          @focus="actions.onFocus"
          @blur="actions.onBlur"
          @clear="clearAndFocus"
        />
      </template>
    </VTextField>
    <span v-if="storedValue.display.value !== undefined" :id="storedValue.id" hidden>
      {{ storedValue.label.value }} {{ storedValue.display.value }}
    </span>
    <span v-if="!asCell && cellErrorId" :id="cellErrorId" hidden>{{ errors }}</span>
  </component>
</template>

<script setup lang="ts">
import { useVuetifyControl } from '../util/controlFeedback';
import { InputAdornmentGroup } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useInputAdornments,
  useControlOrCell,
  useNumberControlInput,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { ControlWrapper, determineClearValue } from '@jsonforms/vue-vuetify';
import CellContent from '../cells/CellContent.vue';
import { useVuetifyExtendedCell } from '../cells/common';
import TextClearButton from '../components/TextClearButton.vue';
import { computed } from 'vue';
import { VBtn, VIcon, VTextField, VTooltip } from 'vuetify/components';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const { binding, controlBinding, control } = useControlOrCell(
  props,
  useVuetifyControl,
  useVuetifyExtendedCell,
);
const wrapper = props.asCell ? CellContent : ControlWrapper;
const wrapperProps = computed(() =>
  controlBinding
    ? {
        ...controlBinding.controlWrapper.value,
        styles: controlBinding.styles,
        appliedOptions: controlBinding.appliedOptions.value,
        isFocused: controlBinding.isFocused.value,
      }
    : {},
);
const { clearable, appliedOptions, vuetifyProps, onChange, handleFocus, handleBlur } = binding;
const fieldOptions = computed(() => vuetifyProps('v-text-field'));
const { startAdornments, endAdornments } = useInputAdornments(() => appliedOptions.value);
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
  () => props.asCell || props.uischema.options?.tableCell === true,
  fieldOptions,
);
const hideDetails = computed(
  () => props.asCell || (appliedOptions.value.hideControlFeedback && !error.value) || undefined,
);
const describedBy = computed(() => {
  if (storedValue.display.value === undefined && !cellErrorId.value) return {};
  const { id = `${control.value.id}-input` } = fieldOptions.value;
  return {
    'aria-describedby': storedValue.describedBy(
      fieldOptions.value['aria-describedby'],
      !hideDetails.value && !cellErrorId.value && `${id}-messages`,
      cellErrorId.value,
    ),
  };
});
const presentation = computed(() => {
  const { hideLabel, hideControlFeedback } = appliedOptions.value;
  return {
    label: hideLabel ? undefined : controlBinding?.computedLabel.value,
    'aria-labelledby': null,
    'aria-label':
      fieldOptions.value.label ?? cellLabel.value ?? controlBinding?.control.value.label,
    error: !!errors.value,
    errorMessages: hideControlFeedback ? error.value : errors.value,
    hideDetails: hideDetails.value,
    ...fieldOptions.value,
    ...describedBy.value,
  };
});

function clearAndFocus(input: HTMLInputElement | HTMLTextAreaElement | null) {
  input?.focus();
  clear();
}
</script>

<style scoped>
.jsonforms-vuetify-steps {
  display: flex;
  flex-direction: column;
}
.jsonforms-vuetify-steps :deep(.v-btn) {
  inline-size: 1.5rem;
  block-size: 1rem;
}
</style>
