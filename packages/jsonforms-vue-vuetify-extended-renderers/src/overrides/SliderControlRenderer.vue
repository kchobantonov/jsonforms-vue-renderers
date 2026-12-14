<template>
  <ControlWrapper
    v-bind="controlWrapper"
    :styles="styles"
    :is-focused="isFocused"
    :applied-options="appliedOptions"
  >
    <SliderField
      v-bind="field"
      @clear="clear"
      @keydown.capture="!nativeProps.noKeyboard && commitSingleKey($event)"
      @keyup="!nativeProps.noKeyboard && confirmKey($event)"
    >
      <VSlider
        v-bind="nativeProps"
        :class="styles.control.input"
        :disabled="unavailable"
        :readonly="control.readonly"
        :autofocus="appliedOptions.focus"
        :label="computedLabel"
        :hint="control.description"
        :persistent-hint="persistentHint()"
        :error-messages="control.errors"
        :step="track.step"
        :min="track.minimum"
        :max="track.maximum"
        :model-value="track.position"
        @update:model-value="change"
        @end="confirm"
        @focus="handleFocus"
        @blur="handleBlur"
      >
        <template #thumb-label>{{ valueText }}</template>
        <template v-if="$slots.prepend" #prepend>
          <slot name="prepend" />
        </template>
        <template v-if="$slots.append" #append>
          <slot name="append" />
        </template>
      </VSlider>
      <template v-if="canClear" #clear="{ clear: clearAndFocus }">
        <VBtn size="small" variant="text" type="button" @click="clearAndFocus">
          {{ t('control.clearValue', 'Clear value') }}
        </VBtn>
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
import type { ControlElement } from '@jsonforms/core';
import { computed } from 'vue';
import {
  rendererProps,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { ControlWrapper, determineClearValue, useVuetifyControl } from '@jsonforms/vue-vuetify';
import { VBtn, VSlider } from 'vuetify/components';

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
const t = useTranslator();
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
const {
  track,
  field,
  unavailable,
  canClear,
  valueText,
  change,
  confirm,
  clear,
  confirmKey,
  commitSingleKey,
} = useSliderControl(binding, slider, widgetLimited, determineClearValue(0));
</script>
