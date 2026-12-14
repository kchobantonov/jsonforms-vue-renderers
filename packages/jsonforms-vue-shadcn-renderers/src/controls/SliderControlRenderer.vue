<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <Slider
      class="jsonforms-shadcn-slider"
      v-bind="shadcnProps('SliderRoot')"
      :model-value="[slider.position]"
      :min="slider.minimum"
      :max="trackMaximum"
      :step="widgetStep"
      :disabled="disabled"
      @update:model-value="commitPosition"
      @pointerup="confirmPointer"
      @keydown.capture="commitSingleKey"
      @keyup="confirmKey"
    />
    <div v-if="diagnostic" role="status">{{ diagnostic }}</div>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { sliderState } from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { computed } from 'vue';
import {
  rendererProps,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { Slider } from '@jsonforms-vue-shadcn-ui/slider';
import { determineClearValue, useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { isDisabled, numberValue } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue(undefined);
const { control, appliedOptions, shadcnProps, controlWrapper, onChange, styles } = useShadcnControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => numberValue(Array.isArray(value) ? value[0] : value, clearValue),
);

const t = useTranslator();
const slider = computed(() => sliderState(control.value.schema, control.value.data));
const trackMaximum = computed(() => {
  const { minimum, maximum, singleValue } = slider.value;
  return singleValue ? minimum + Math.max(1, Math.abs(minimum) * Number.EPSILON) : maximum;
});
const widgetDecimals = (value: number) => (String(value).split('.')[1] ?? '').length;
const widgetStep = computed(() => {
  const { minimum, maximum, step, singleValue } = slider.value;
  const span = maximum - minimum;
  if (singleValue) return 1;
  if (step === 0) return Math.min(1, span / 100 || span);
  const schema = control.value.schema;
  if (schema.type === 'integer' || schema.multipleOf !== undefined) return step;
  const endpointDecimals = Math.max(widgetDecimals(minimum), widgetDecimals(maximum));
  return Math.min(step, span, 10 ** -endpointDecimals);
});
const precisionLimited = computed(() => {
  const { usable, singleValue, minimum, maximum } = slider.value;
  if (!usable || singleValue) return slider.value.precisionLimited;
  // This Reka version counts the characters after the decimal point,
  // so exponent notation can make it round a valid choice to zero.
  const step = widgetStep.value;
  const digits = widgetDecimals(step);
  // On a continuous range Reka clamps after rounding, so open endpoints
  // remain safe even when their neighboring floats have more decimals.
  const schema = control.value.schema;
  const values =
    schema.type === 'integer' || schema.multipleOf !== undefined
      ? [minimum, maximum, step]
      : [step];
  return values.some((value) => Number(value.toFixed(digits)) !== value);
});
const disabled = computed(
  () => isDisabled(control.value) || !slider.value.usable || precisionLimited.value,
);
const diagnostic = computed(() => {
  if (precisionLimited.value)
    return t.value(
      'slider.precisionLimit',
      'This range cannot be represented accurately by the slider',
    );
  if (!slider.value.usable)
    return t.value('slider.noValidValues', 'No selectable values in this range');
  return undefined;
});
const commit = (value: unknown) => {
  if (!disabled.value && slider.value.accepts(value) && control.value.data !== value)
    onChange([value]);
};
const commitPosition = (value: number[] | undefined) => {
  if (!slider.value.singleValue) commit(value?.[0]);
};
const confirmPointer = (event: PointerEvent) => {
  const { singleValue, missing, invalid, position } = slider.value;
  if (event.button === 0 && (singleValue || missing || invalid)) commit(position);
};
const confirmKey = (event: KeyboardEvent) => {
  const { missing, invalid, singleValue, position } = slider.value;
  if (
    !singleValue &&
    (missing || invalid) &&
    event.target instanceof Element &&
    event.target.getAttribute('role') === 'slider' &&
    [
      'ArrowLeft',
      'ArrowRight',
      'ArrowDown',
      'ArrowUp',
      'Home',
      'End',
      'PageUp',
      'PageDown',
    ].includes(event.key)
  ) {
    commit(position);
  }
};
const commitSingleKey = (event: KeyboardEvent) => {
  if (
    slider.value.singleValue &&
    !disabled.value &&
    event.target instanceof Element &&
    event.target.getAttribute('role') === 'slider' &&
    [
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
      'PageUp',
      'PageDown',
      ' ',
    ].includes(event.key)
  ) {
    event.preventDefault();
    event.stopPropagation();
    commit(slider.value.position);
  }
};
</script>
