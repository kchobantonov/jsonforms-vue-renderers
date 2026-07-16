<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <SelectRoot
      :collection="collection"
      :model-value="selectedValue"
      :disabled="isDisabled(control)"
      :read-only="control.readonly"
      :invalid="!!control.errors"
      :required="control.required"
      v-bind="arkProps('SelectRoot')"
      @value-change="onValueChange"
    >
      <SelectControl class="jsonforms-ark-select-control">
        <SelectTrigger
          :id="inputId(control)"
          class="jsonforms-ark-select-trigger"
          :aria-invalid="!!control.errors"
          v-bind="arkProps('SelectTrigger')"
        >
          <SelectValueText :placeholder="appliedOptions.placeholder ?? 'Select...'" />
          <SelectIndicator class="jsonforms-ark-select-indicator">⌄</SelectIndicator>
        </SelectTrigger>
        <SelectClearTrigger
          v-if="clearable && selectedValue?.length"
          class="jsonforms-ark-select-clear-trigger"
          aria-label="Clear value"
          title="Clear value"
        >
          ×
        </SelectClearTrigger>
      </SelectControl>
      <SelectPositioner class="jsonforms-ark-select-positioner">
        <SelectContent class="jsonforms-ark-select-content">
          <SelectList>
            <SelectItem
              v-for="item in collection.items"
              :key="item.value"
              :item="item"
              class="jsonforms-ark-select-item"
            >
              <SelectItemText>{{ item.label }}</SelectItemText>
              <SelectItemIndicator class="jsonforms-ark-select-item-indicator"
                >✓</SelectItemIndicator
              >
            </SelectItem>
          </SelectList>
        </SelectContent>
      </SelectPositioner>
      <SelectHiddenSelect />
    </SelectRoot>
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumControl, type RendererProps } from '@jsonforms/vue';
import {
  SelectContent,
  SelectControl,
  SelectClearTrigger,
  SelectHiddenSelect,
  SelectIndicator,
  SelectItem,
  SelectItemIndicator,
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
const { control, clearable, appliedOptions, arkProps, controlWrapper, onChange, styles } =
  useArkControl(useJsonFormsOneOfEnumControl(props as RendererProps<ControlElement>), (value) =>
    value === null ? clearValue : value,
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
