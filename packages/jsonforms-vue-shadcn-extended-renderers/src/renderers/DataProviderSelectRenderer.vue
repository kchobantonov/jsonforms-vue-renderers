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
      :model-value="selectedText"
      :aria-label="control.label"
      :autofocus="appliedOptions.focus"
      :aria-invalid="!!(providerError || control.errors)"
      readonly
    />
    <ClearableField
      v-else
      select
      :show="clearable && control.data !== undefined && control.data !== ''"
      :disabled="disabled"
      @clear="choose(undefined)"
    >
      <Select
        v-bind="nativeProps"
        :model-value="control.data"
        :disabled="disabled"
        @update:model-value="choose"
        @focus="handleFocus"
        @blur="handleBlur"
      >
        <SelectTrigger
          :id="`${control.id}-input`"
          class="jsonforms-shadcn-select-trigger"
          :aria-invalid="!!control.errors || !!providerError"
          v-bind="shadcnProps('SelectTrigger')"
        >
          <SelectValue :placeholder="placeholder" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in items" :key="item.value" :value="item.value">
            {{ item.label }}
          </SelectItem>
        </SelectContent>
      </Select>
    </ClearableField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import {
  ControlWrapper,
  ClearableField,
  determineClearValue,
  useShadcnControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@jsonforms-vue-shadcn-ui/select';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import {
  DataProviderKey,
  useDataProviderSelect,
  type DataProvider,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { computed, inject } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const dataProvider = inject<DataProvider | null>(DataProviderKey, null);
const clearValue = determineClearValue('');
const widget = useShadcnControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => (value === null ? clearValue : value),
);
const {
  control,
  appliedOptions,
  controlWrapper,
  handleBlur,
  handleFocus,
  clearable,
  shadcnProps,
  styles,
} = widget;

const nativeProps = computed(() => shadcnProps('SelectRoot'));
const { items, providerError, disabled, inspectable, placeholder, selectedText, choose } =
  useDataProviderSelect(dataProvider, widget, clearValue, nativeProps, 'Select...');
</script>
