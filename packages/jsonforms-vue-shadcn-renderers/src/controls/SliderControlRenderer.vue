<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <SliderField
      v-bind="field"
      @clear="clear"
      @keydown.capture="commitSingleKey"
      @keyup="confirmKey"
      @focusin="handleFocus"
      @focusout="handleBlur"
    >
      <Slider
        class="jsonforms-shadcn-slider"
        v-bind="nativeProps"
        :model-value="[track.position]"
        :min="track.minimum"
        :max="track.maximum"
        :step="widgetStep"
        :disabled="unavailable"
        @update:model-value="change($event?.[0])"
        @pointerup="confirmPointer"
      />
      <template v-if="canClear" #clear="{ clear: clearAndFocus }">
        <Button type="button" variant="ghost" size="sm" @click="clearAndFocus">
          {{ t('control.clearValue', 'Clear value') }}
        </Button>
      </template>
    </SliderField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { SliderField } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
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
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Slider } from '@jsonforms-vue-shadcn-ui/slider';
import { determineClearValue, useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';

const props = defineProps(rendererProps<ControlElement>());
const binding = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const { control, appliedOptions, shadcnProps, controlWrapper, styles, handleFocus, handleBlur } =
  binding;
const t = useTranslator();
const nativeProps = computed(() => shadcnProps('SliderRoot'));
const slider = computed(() => sliderState(control.value.schema, control.value.data));
const widgetStep = computed(() => {
  const { minimum, maximum, step } = sliderTrack(slider.value);
  const span = maximum - minimum;
  return step || (slider.value.singleValue ? 1 : Math.min(1, span / 100 || span));
});
const widgetLimited = computed(() => {
  const state = slider.value;
  if (!state.usable || state.singleValue) return false;
  const { minimum, maximum, step } = sliderTrack(state);
  // Reka rounds using the number of digits in its increment.
  const digits = (String(widgetStep.value).split('.')[1] ?? '').length;
  const positions = step ? [minimum, maximum, step] : [widgetStep.value];
  return positions.some((value) => Number(value.toFixed(digits)) !== value);
});
const { track, field, unavailable, canClear, change, confirm, clear, confirmKey, commitSingleKey } =
  useSliderControl(binding, slider, widgetLimited, determineClearValue(0), nativeProps);

function confirmPointer(event: PointerEvent) {
  if (event.button === 0) confirm();
}
</script>
