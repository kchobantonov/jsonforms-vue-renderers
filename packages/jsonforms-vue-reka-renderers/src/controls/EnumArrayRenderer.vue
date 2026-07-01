<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <select
      :id="inputId(control)"
      class="jsonforms-reka-native-select"
      multiple
      :value="control.data ?? []"
      :disabled="isDisabled(control)"
      :aria-invalid="!!control.errors"
      @change="change"
    >
      <option
        v-for="option in options"
        :key="String(option.value)"
        :value="option.value"
        :selected="(control.data ?? []).includes(option.value)"
      >
        {{ option.label }}
      </option>
    </select>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsMultiEnumControl, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { useRekaControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { enumOptions, inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const { control, appliedOptions, controlWrapper, onChange, styles } = useRekaControl(
  useJsonFormsMultiEnumControl(props as RendererProps<ControlElement>),
);
const options = computed(() => enumOptions(control.value));
const change = (event: Event) => {
  const selected = Array.from((event.target as HTMLSelectElement).selectedOptions).map(
    (option) => option.value,
  );
  onChange(selected);
};
</script>
