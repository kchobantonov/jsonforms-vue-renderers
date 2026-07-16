<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <SelectRoot
      :collection="collection"
      :model-value="selectedValue"
      :multiple="true"
      :disabled="isDisabled(control)"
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
          v-if="clearable && selectedValue.length"
          class="jsonforms-ark-select-clear-trigger"
          aria-label="Clear values"
          title="Clear values"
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
import { rendererProps, useJsonFormsMultiEnumControl, type RendererProps } from '@jsonforms/vue';
import {
  SelectClearTrigger,
  SelectContent,
  SelectControl,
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
import { useArkControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { enumOptions, inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const { control, clearable, appliedOptions, arkProps, controlWrapper, onChange, styles } =
  useArkControl(useJsonFormsMultiEnumControl(props as RendererProps<ControlElement>));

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
  Array.isArray(control.value.data) ? control.value.data.map(String) : [],
);

const onValueChange = (details: { value?: string[] }) => {
  const values = details.value ?? [];
  onChange(
    values
      .map((value) => options.value.find((option) => String(option.value) === value)?.value)
      .filter((value) => value !== undefined),
  );
};
</script>
