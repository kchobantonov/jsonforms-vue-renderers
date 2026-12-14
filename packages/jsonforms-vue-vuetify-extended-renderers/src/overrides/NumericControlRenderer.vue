<template>
  <component
    :is="wrapper"
    v-bind="wrapperProps"
    :errors="errors"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <VTextField
      ref="field"
      :id="`${control.id}-input`"
      class="jsonforms-vuetify-number"
      :class="controlBinding?.styles.control.input"
      :disabled="!control.enabled"
      :readonly="control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder"
      :hint="controlBinding?.controlWrapper.value.description"
      :persistent-hint="controlBinding?.persistentHint()"
      :required="controlBinding?.controlWrapper.value.required"
      :density="asCell ? 'compact' : undefined"
      v-bind="presentation"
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
        <VBtn
          v-if="editable && clearable && control.data != null"
          class="jsonforms-vuetify-number-clear"
          type="button"
          variant="text"
          density="compact"
          size="x-small"
          icon="mdi-close-circle"
          :aria-label="t('control.clearValue', 'Clear value')"
          @mousedown.prevent
          @click.stop="clearAndFocus"
        />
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
    </VTextField>
  </component>
</template>

<script setup lang="ts">
import { InputAdornmentGroup } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  normalizeInputAdornments,
  useNumericInput,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsCell,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { ControlWrapper, determineClearValue, useVuetifyControl } from '@jsonforms/vue-vuetify';
import CellContent from '../cells/CellContent.vue';
import { useVuetifyExtendedCell } from '../cells/common';
import { computed, useTemplateRef } from 'vue';
import { VBtn, VIcon, VTextField } from 'vuetify/components';

defineOptions({ inheritAttrs: false });
const t = useTranslator();
const props = defineProps({ ...rendererProps<ControlElement>(), asCell: Boolean });
const field = useTemplateRef<InstanceType<typeof VTextField>>('field');
const renderer = props as RendererProps<ControlElement>;
const controlBinding = props.asCell ? undefined : useVuetifyControl(useJsonFormsControl(renderer));
const cellBinding = props.asCell ? useVuetifyExtendedCell(useJsonFormsCell(renderer)) : undefined;
const binding = (cellBinding ?? controlBinding)!;
const control = (cellBinding?.cell ?? controlBinding?.control)!;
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
const startAdornments = computed(() =>
  normalizeInputAdornments(appliedOptions.value.startAdornment),
);
const endAdornments = computed(() => normalizeInputAdornments(appliedOptions.value.endAdornment));
const integer = computed(() => control.value.schema.type === 'integer');
const { text, error, editable, step, change, stepBy, clear } = useNumericInput(
  control,
  appliedOptions,
  integer,
  onChange,
  determineClearValue(0),
);
const errors = computed(() => error.value || control.value.errors);
const presentation = computed(() => {
  const { hideLabel, hideControlFeedback } = appliedOptions.value;
  return {
    label: hideLabel ? undefined : controlBinding?.computedLabel.value,
    'aria-label': hideLabel ? controlBinding?.control.value.label : undefined,
    error: !!errors.value,
    errorMessages: hideControlFeedback ? error.value : errors.value,
    hideDetails: props.asCell || (hideControlFeedback && !error.value) || undefined,
    ...fieldOptions.value,
  };
});

function clearAndFocus() {
  (field.value?.$el as HTMLElement | undefined)?.querySelector('input')?.focus();
  clear();
}
</script>

<style scoped>
.jsonforms-vuetify-number-clear {
  opacity: 0;
}
.jsonforms-vuetify-number:hover .jsonforms-vuetify-number-clear,
.jsonforms-vuetify-number:focus-within .jsonforms-vuetify-number-clear {
  opacity: 1;
}
@media (hover: none) {
  .jsonforms-vuetify-number-clear {
    opacity: 1;
  }
}
.jsonforms-vuetify-steps {
  display: flex;
  flex-direction: column;
}
.jsonforms-vuetify-steps :deep(.v-btn) {
  inline-size: 1.5rem;
  block-size: 1rem;
}
</style>
