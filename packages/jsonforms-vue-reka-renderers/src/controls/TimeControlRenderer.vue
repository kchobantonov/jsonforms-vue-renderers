<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <ClearableField
      trailing
      :show="clearable && control.data !== '' && control.data != null"
      :disabled="isDisabled(control)"
      @clear="onChange(clearValue)"
    >
      <TimeFieldRoot
        v-slot="{ segments }"
        :id="inputId(control)"
        :model-value="timeValue"
        :disabled="isDisabled(control)"
        :readonly="control.readonly"
        :required="control.required"
        :hour-cycle="hourCycle"
        granularity="second"
        class="jsonforms-reka-date-field jsonforms-reka-time-field"
        :aria-invalid="control.errors ? 'true' : undefined"
        v-bind="rekaProps('TimeFieldRoot')"
        @update:model-value="onChange(dateValueOutput($event, saveFormat))"
        @focusin="handleFocus"
        @focusout="handleBlur"
      >
        <TimeFieldInput
          v-for="(segment, index) in segments"
          :key="`${segment.part}-${index}`"
          :part="segment.part"
          class="jsonforms-reka-date-segment"
          :class="{ 'jsonforms-reka-date-literal': segment.part === 'literal' }"
        >
          {{ segment.value }}
        </TimeFieldInput>
        <svg class="jsonforms-reka-time-icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      </TimeFieldRoot>
    </ClearableField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { TimeFieldInput, TimeFieldRoot } from 'reka-ui';
import { computed } from 'vue';
import { determineClearValue, useRekaControl } from '../util';
import ClearableField from './ClearableField.vue';
import ControlWrapper from './ControlWrapper.vue';
import { dateValueOutput, inputId, isDisabled, timeFormats, toTime } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  clearable,
  appliedOptions,
  rekaProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useRekaControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
);
const saveFormat = computed(() => appliedOptions.value.timeSaveFormat ?? 'HH:mm:ss');
const timeValue = computed(() => toTime(control.value.data, saveFormat.value, timeFormats));
const hourCycle = computed<12 | 24 | undefined>(() =>
  appliedOptions.value.ampm === true ? 12 : appliedOptions.value.ampm === false ? 24 : undefined,
);
</script>
