<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <div @keydown.capture="commitKey" @keyup="confirmKey">
      <Slider
        v-bind="antdvProps('Slider')"
        :id="control.id + '-input'"
        :value="slider.position"
        :min="slider.minimum"
        :max="trackMaximum"
        :step="widget.step"
        :marks="widget.marks"
        :disabled="disabled"
        @update:value="commitPosition"
        @after-change="commitComplete"
        @focus="handleFocus"
        @blur="handleBlur"
      />
      <div v-if="diagnostic" role="status">{{ diagnostic }}</div>
    </div>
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
import { Slider, type SliderProps } from 'ant-design-vue';
import { determineClearValue, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { isReadonlyDisabled, numberValue } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue(undefined);
const {
  control,
  appliedOptions,
  antdvProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>), (value) =>
  numberValue(value, clearValue),
);

const t = useTranslator();
const slider = computed(() => sliderState(control.value.schema, control.value.data));
const trackMaximum = computed(() => {
  const { minimum, maximum, singleValue } = slider.value;
  // The widget divides by the track's width. Singleton events still commit
  // the actual value, regardless of the coordinate used to draw the track.
  return singleValue ? minimum + Math.max(1, Math.abs(minimum) * Number.EPSILON) : maximum;
});
const widget = computed(() => {
  const { minimum, maximum, step, usable, singleValue } = slider.value;
  if (!usable) return { step: 1, marks: {}, precisionLimited: false };
  const authoredMarks = antdvProps('Slider').marks as SliderProps['marks'];
  const marks = Object.fromEntries(
    Object.entries(authoredMarks ?? {}).filter(([value]) => slider.value.accepts(Number(value))),
  );
  if (singleValue) {
    marks[minimum] ??= String(minimum);
    return { step: null, marks, precisionLimited: false };
  }

  const digits = (String(step).split('.')[1] ?? '').length;
  if (
    step > 0 &&
    [minimum, maximum, step].every((value) => Number(value.toFixed(digits)) === value)
  ) {
    return { step, marks, precisionLimited: false };
  }
  const schema = control.value.schema;
  if (schema.type === 'integer' || schema.multipleOf !== undefined) {
    return { step: 1, marks: {}, precisionLimited: true };
  }

  // Ant Design Vue rounds to the digits in step alone. For unconstrained
  // numbers, preserve fractional endpoints using a bounded set of marks.
  const span = maximum - minimum;
  const spacing = Math.max(step, span / 100) || span;
  marks[minimum] ??= '';
  marks[maximum] ??= '';
  marks[slider.value.position] ??= '';
  for (let index = 1; index < Math.min(100, Math.ceil(span / spacing)); index++) {
    const value = minimum + index * spacing;
    if (slider.value.accepts(value)) marks[value] ??= '';
  }
  return { step: null, marks, precisionLimited: false };
});

const unavailable = computed(() => !slider.value.usable || widget.value.precisionLimited);
const disabled = computed(() => isReadonlyDisabled(control.value) || unavailable.value);
const diagnostic = computed(() => {
  if (!unavailable.value) return undefined;
  return slider.value.precisionLimited || widget.value.precisionLimited
    ? t.value('slider.precisionLimit', 'This range cannot be represented accurately by the slider')
    : t.value('slider.noValidValues', 'No selectable values in this range');
});
const commit = (value: unknown) => {
  if (!disabled.value && slider.value.accepts(value) && control.value.data !== value)
    onChange(value);
};
const commitPosition = (value: unknown) => {
  if (!slider.value.singleValue) commit(value);
};
const commitComplete = (value: unknown) => {
  if (slider.value.singleValue) commit(slider.value.position);
  else if ((slider.value.missing || slider.value.invalid) && value === slider.value.position)
    commit(value);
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
const commitKey = (event: KeyboardEvent) => {
  if (
    disabled.value ||
    widget.value.step !== null ||
    !(event.target instanceof Element) ||
    event.target.getAttribute('role') !== 'slider'
  )
    return;

  const { key } = event;
  if (
    ![
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
      'PageUp',
      'PageDown',
      ' ',
    ].includes(key)
  )
    return;
  if (key === ' ' && !slider.value.singleValue) return;
  event.preventDefault();
  event.stopPropagation();
  if (slider.value.singleValue || key === 'Home') return commit(slider.value.minimum);
  if (key === 'End') return commit(slider.value.maximum);

  // The legacy widget's keyboard path reads the labels when step is null.
  // Move between the numeric mark positions, leaving pointer input native.
  const { reverse, vertical } = antdvProps('Slider');
  const backwards =
    key === 'PageDown' ||
    (vertical
      ? key === 'ArrowLeft' || (reverse ? key === 'ArrowUp' : key === 'ArrowDown')
      : key === 'ArrowDown' || (reverse ? key === 'ArrowRight' : key === 'ArrowLeft'));
  const positions = Object.keys(widget.value.marks)
    .map(Number)
    .sort((a, b) => a - b);
  const current = positions.indexOf(slider.value.position);
  const distance = key === 'PageUp' || key === 'PageDown' ? 2 : 1;
  const next = current + (backwards ? -distance : distance);
  commit(positions[Math.max(0, Math.min(positions.length - 1, next))]);
};
</script>
