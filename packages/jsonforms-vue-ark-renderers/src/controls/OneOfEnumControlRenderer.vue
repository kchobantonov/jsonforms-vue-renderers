<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <SelectRoot
      :collection="collection"
      :value="selectedValue"
      :disabled="isDisabled(control)"
      v-bind="arkProps('SelectRoot')"
      @value-change="onValueChange"
    >
      <SelectTrigger
        :id="inputId(control)"
        class="jsonforms-ark-select-trigger"
        :aria-invalid="!!control.errors"
        v-bind="arkProps('SelectTrigger')"
      >
        <SelectValueText :placeholder="appliedOptions.placeholder ?? 'Select...'" />
      </SelectTrigger>
      <SelectPositioner>
        <SelectContent class="jsonforms-ark-select-content">
          <SelectList>
            <SelectItem
              v-for="option in options"
              :key="String(option.value)"
              :item="{ label: option.label, value: String(option.value) }"
              class="jsonforms-ark-select-item"
            >
              <SelectItemText>{{ option.label }}</SelectItemText>
            </SelectItem>
          </SelectList>
        </SelectContent>
      </SelectPositioner>
    </SelectRoot>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumControl, type RendererProps } from '@jsonforms/vue';
import {
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectList,
  SelectPositioner,
  SelectRoot,
  SelectTrigger,
  SelectValueText,
  createListCollection,
} from '@ark-ui/vue/select';
import { computed } from 'vue';
import { determineClearValue, useArkControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { enumOptions, inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const {
  control,
  appliedOptions,
  arkProps,
  controlWrapper,
  onChange,
  styles,
} = useArkControl(
  useJsonFormsOneOfEnumControl(props as RendererProps<ControlElement>),
  (value) => (value === null ? clearValue : value),
);

const options = computed(() => enumOptions(control.value));
const collection = computed(() =>
  createListCollection({
    items: options.value.map((option) => ({
      label: option.label,
      value: String(option.value),
    })),
  }),
);
const selectedValue = computed(() =>
  control.value.data === undefined ? undefined : [String(control.value.data)],
);

const onValueChange = (details: { value?: string[] }) => {
  const [value] = details.value ?? [];
  const selected = options.value.find((option) => String(option.value) === value);
  onChange(selected?.value);
};
</script>
