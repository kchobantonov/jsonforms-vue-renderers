<template>
  <component
    :is="inTable ? CellContent : wrapper"
    v-bind="inTable ? {} : wrapperProps"
    :errors="errors"
    :error-id="cellErrorId"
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
      :density="inTable ? 'compact' : undefined"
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
              :size="24"
              icon="mdi-information-outline"
              :aria-label="storedValue.label.value"
              :aria-describedby="storedValue.id"
            />
          </template>
        </VTooltip>
        <div v-if="editable" class="jsonforms-vuetify-steps d-flex flex-column">
          <VBtn
            type="button"
            variant="text"
            size="x-small"
            :width="24"
            :height="16"
            icon="mdi-chevron-up"
            aria-label="Increase value"
            @mousedown.prevent
            @click.stop="stepBy(1)"
          />
          <VBtn
            type="button"
            variant="text"
            size="x-small"
            :width="24"
            :height="16"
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
  </component>
</template>

<script setup lang="ts">
import { useVuetifyControlOrCell } from '../util/controlFeedback';
import { InputAdornmentGroup } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  useInputAdornments,
  useNumberControlInput,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { rendererProps } from '@jsonforms/vue';
import { determineClearValue } from '@jsonforms/vue-vuetify';
import CellContent from '../cells/CellContent.vue';
import TextClearButton from '../components/TextClearButton.vue';
import { computed } from 'vue';
import { VBtn, VIcon, VTextField, VTooltip } from 'vuetify/components';

defineOptions({ inheritAttrs: false });
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const { binding, controlBinding, control, compact, wrapper, wrapperProps } =
  useVuetifyControlOrCell(props);
const inTable = computed(() => compact.value || props.uischema.options?.tableCell === true);
const { clearable, appliedOptions, vuetifyProps, onChange, handleFocus, handleBlur } = binding;
const fieldOptions = computed(() => ({
  ...(inTable.value ? { variant: 'plain' as const } : {}),
  ...vuetifyProps('v-text-field'),
}));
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
  inTable,
  fieldOptions,
);
const hideDetails = computed(
  () => inTable.value || (appliedOptions.value.hideControlFeedback && !error.value) || undefined,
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
    label: inTable.value || hideLabel ? undefined : controlBinding?.computedLabel.value,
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
:deep(:is(.v-field--variant-underlined, .v-field--variant-plain)) .jsonforms-vuetify-steps {
  /* Fit the stacked buttons into the label padding of the inner adornment. */
  margin-block-start: -8px;
}
</style>
