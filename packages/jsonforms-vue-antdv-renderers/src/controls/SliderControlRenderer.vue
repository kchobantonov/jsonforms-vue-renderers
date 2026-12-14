<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <SliderField v-bind="field" @clear="clear" @keydown.capture="commitMarkKey" @keyup="confirmKey">
      <Slider
        v-bind="nativeProps"
        :value="track.position"
        :min="track.minimum"
        :max="track.maximum"
        :step="widget.step"
        :marks="widget.marks"
        :disabled="disabled"
        @update:value="change"
        @after-change="confirm"
        @focus="handleFocus"
        @blur="handleBlur"
      />
      <template v-if="canClear" #clear="{ clear: clearAndFocus }">
        <Button size="small" type="text" html-type="button" @click="clearAndFocus">
          {{ t('control.clearValue', 'Clear value') }}
        </Button>
      </template>
    </SliderField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { SliderField } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  isSliderKey,
  sliderState,
  sliderTrack,
  useSliderControl,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { computed } from 'vue';
import {
  rendererProps,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { Button, Slider, type SliderProps } from 'ant-design-vue';
import { determineClearValue, useAntdvControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';

const props = defineProps(rendererProps<ControlElement>());
const binding = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const { control, appliedOptions, antdvProps, controlWrapper, handleBlur, handleFocus, styles } =
  binding;
const t = useTranslator();
const slider = computed(() => sliderState(control.value.schema, control.value.data));
const nativeProps = computed(() => antdvProps('Slider'));
const widget = computed(() => {
  const state = slider.value;
  const track = sliderTrack(state);
  const marks = usableMarks(state, nativeProps.value.marks);
  if (!state.usable) return { step: 1, marks, precisionLimited: false };
  if (state.singleValue) {
    marks[state.minimum] ??= '';
    return { step: null, marks, precisionLimited: false };
  }
  if (track.step > 0) {
    const digits = (String(track.step).split('.')[1] ?? '').length;
    const supported = [track.minimum, track.maximum, track.step].every(
      (value) => Number(value.toFixed(digits)) === value,
    );
    return { step: track.step, marks, precisionLimited: !supported };
  }
  // A marks-only track keeps an open or sub-unit interval selectable.
  const span = state.maximum - state.minimum;
  const positions = Array.from({ length: 101 }, (_, index) => state.minimum + span * (index / 100));
  for (const value of positions) if (state.accepts(value)) marks[value] ??= '';
  for (const value of [state.minimum, state.maximum, state.position]) marks[value] ??= '';
  return { step: null, marks, precisionLimited: false };
});

function usableMarks(state: ReturnType<typeof sliderState>, authored?: SliderProps['marks']) {
  const marks: NonNullable<SliderProps['marks']> = {};
  for (const [value, mark] of Object.entries(authored ?? {})) {
    const number = Number(value);
    if (!state.accepts(number)) continue;
    const coordinate = state.mapped?.coordinate(number) ?? number;
    if (!state.mapped || state.mapped.read(coordinate) === number) marks[coordinate] = mark;
  }
  return marks;
}

const marksLimited = computed(() => widget.value.precisionLimited);
const { track, field, disabled, canClear, change, confirm, clear, confirmKey, commit } =
  useSliderControl(binding, slider, marksLimited, determineClearValue(0));

function commitMarkKey(event: KeyboardEvent) {
  if (disabled.value || widget.value.step !== null || !isSliderKey(event, slider.value.singleValue))
    return;
  event.preventDefault();
  event.stopPropagation();
  if (slider.value.singleValue || event.key === 'Home') return commit(slider.value.minimum);
  if (event.key === 'End') return commit(slider.value.maximum);

  stepBetweenMarks(event.key);
}

function stepBetweenMarks(key: string) {
  // Ant Design Vue's marks-only keyboard path reads the labels as values.
  const { reverse, vertical } = nativeProps.value;
  const backwards = key === 'PageDown' || movesBack(key, !!vertical, !!reverse);
  const positions = Object.keys(widget.value.marks)
    .map(Number)
    .sort((a, b) => a - b);
  const current = positions.indexOf(slider.value.position);
  const distance = key === 'PageUp' || key === 'PageDown' ? 2 : 1;
  const next = current + (backwards ? -distance : distance);
  commit(positions[Math.max(0, Math.min(positions.length - 1, next))]);
}
function movesBack(key: string, vertical: boolean, reverse: boolean) {
  return vertical
    ? key === 'ArrowLeft' || key === (reverse ? 'ArrowUp' : 'ArrowDown')
    : key === 'ArrowDown' || key === (reverse ? 'ArrowRight' : 'ArrowLeft');
}
</script>
