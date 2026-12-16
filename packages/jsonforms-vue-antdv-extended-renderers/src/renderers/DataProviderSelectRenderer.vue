<template>
  <ControlWrapper
    v-if="dataProvider"
    v-bind="{ ...controlWrapper, errors: providerError || controlWrapper.errors }"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <Input
      v-if="inspectable"
      :id="`${control.id}-input`"
      :value="selectedText"
      :aria-label="control.label"
      :autofocus="appliedOptions.focus"
      :aria-invalid="!!(providerError || control.errors)"
      readonly
    />
    <Select
      v-else
      v-bind="nativeProps"
      :id="`${control.id}-input`"
      :class="styles.control.input"
      :disabled="disabled"
      :placeholder="placeholder"
      :status="control.errors || providerError ? 'error' : undefined"
      :value="control.data"
      :options="items"
      :allow-clear="clearable && !disabled"
      :loading="dataProvider.loading"
      style="width: 100%"
      @update:value="choose"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import {
  DataProviderKey,
  useDataProviderSelect,
  type DataProvider,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  ControlWrapper,
  determineClearValue,
  useAntdvControl,
} from '@chobantonov/jsonforms-vue-antdv-renderers';
import { Input, Select } from 'ant-design-vue';
import { computed, inject } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const dataProvider = inject<DataProvider | null>(DataProviderKey, null);
const clearValue = determineClearValue('');
const widget = useAntdvControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => (value === null ? clearValue : value),
);
const {
  control,
  appliedOptions,
  antdvProps,
  clearable,
  controlWrapper,
  handleBlur,
  handleFocus,
  styles,
} = widget;

const nativeProps = computed(() => antdvProps('Select'));
const { items, providerError, disabled, inspectable, placeholder, selectedText, choose } =
  useDataProviderSelect(dataProvider, widget, clearValue, nativeProps, 'Select...');
</script>
