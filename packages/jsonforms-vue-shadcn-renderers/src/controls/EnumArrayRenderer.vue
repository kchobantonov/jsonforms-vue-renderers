<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <NativeSelect
      :id="inputId(control)"
      class="jsonforms-shadcn-native-select"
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
    </NativeSelect>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsMultiEnumControl, type RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import { NativeSelect } from '@jsonforms-vue-shadcn-ui/native-select';
import { useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { enumOptions, inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const { control, appliedOptions, controlWrapper, onChange, styles } = useShadcnControl(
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
