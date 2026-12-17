<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :is-focused="isFocused"
    :applied-options="appliedOptions"
  >
    <SliderField
      v-bind="field"
      hide-values
      @keydown.capture="!nativeProps.noKeyboard && commitSingleKey($event)"
      @keyup="!nativeProps.noKeyboard && confirmKey($event)"
    >
      <VSlider
        v-bind="nativeProps"
        :class="styles.control.input"
        :disabled="unavailable"
        :readonly="field.readonly"
        :autofocus="appliedOptions.focus"
        :label="computedLabel"
        :hint="control.description"
        :persistent-hint="persistentHint()"
        :error-messages="control.errors"
        :step="track.step"
        :min="track.minimum"
        :max="track.maximum"
        :model-value="track.position"
        :thumb-label="thumbLabel"
        :ticks="nativeProps.ticks ?? endpointTicks"
        :show-ticks="nativeProps.showTicks ?? 'always'"
        @update:model-value="change"
        @start="dragging = true"
        @end="finishDrag"
        @touchcancel="dragging = false"
        @focus="handleFocus"
        @blur="handleBlur"
      >
        <template #thumb-label>{{ valueText }}</template>
        <template v-if="slider.missing || slider.invalid" #details>
          <VMessages active :messages="valueText" />
        </template>
        <template v-if="$slots.prepend" #prepend>
          <slot name="prepend" />
        </template>
        <template v-if="$slots.append" #append>
          <slot name="append" />
        </template>
      </VSlider>
    </SliderField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { useVuetifyControl } from '../util/controlFeedback';
import { SliderField } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  sliderState,
  sliderTrack,
  useSliderControl,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type { ControlElement } from '@jsonforms/core';
import { computed, shallowRef } from 'vue';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import { ControlWrapper, determineClearValue } from '@jsonforms/vue-vuetify';
import { VMessages, VSlider } from 'vuetify/components';

defineOptions({ name: 'slider-control-renderer' });
const props = defineProps(rendererProps<ControlElement>());
const binding = useVuetifyControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const {
  control,
  controlWrapper,
  styles,
  isFocused,
  appliedOptions,
  computedLabel,
  persistentHint,
  vuetifyProps,
  handleFocus,
  handleBlur,
} = binding;
const slider = computed(() => sliderState(control.value.schema, control.value.data));
const nativeProps = computed(() => {
  const options = vuetifyProps('v-slider');
  const mapped = slider.value.mapped;
  const authored: number[] | Record<string, string> | undefined = options.ticks;
  if (!mapped || !authored) return options;
  const ticks = Array.isArray(authored)
    ? authored.map((value: number) => [value, String(value)] as const)
    : Object.entries(authored);
  return {
    ...options,
    ticks: Object.fromEntries(
      ticks.flatMap(([value, label]) => {
        const number = Number(value);
        const coordinate = mapped.coordinate(number);
        return mapped.read(coordinate) === number ? [[coordinate, label]] : [];
      }),
    ),
  };
});
const widgetLimited = computed(() => {
  const state = slider.value;
  if (!state.usable || state.singleValue || state.step === 0) return false;
  const { minimum, maximum, step } = sliderTrack(state);
  const decimals = (value: number) => (String(value).split('.')[1] ?? '').length;
  const digits = Math.max(decimals(minimum), decimals(step));
  return [minimum, maximum, step].some((value) => Number(value.toFixed(digits)) !== value);
});
const { track, field, unavailable, valueText, change, confirm, confirmKey, commitSingleKey } =
  useSliderControl(binding, slider, widgetLimited, determineClearValue(0), nativeProps);
const dragging = shallowRef(false);
const thumbLabel = computed(() => {
  const mode = nativeProps.value.thumbLabel ?? 'hover';
  return mode === 'hover' && dragging.value ? 'always' : mode;
});

function finishDrag() {
  dragging.value = false;
  confirm();
}

const endpointTicks = computed(() => {
  const { minimum, maximum, usable, singleValue } = slider.value;
  if (!usable) return [];
  const ticks = { [track.value.minimum]: String(minimum) };
  if (!singleValue) ticks[track.value.maximum] = String(maximum);
  return ticks;
});
</script>
