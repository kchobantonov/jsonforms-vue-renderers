<template>
  <ControlWrapper
    v-if="dataProvider"
    v-bind="{ ...controlWrapper, errors: providerError || controlWrapper.errors }"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <Select
      :id="`${control.id}-input`"
      :class="styles.control.input"
      :disabled="!control.enabled || control.readonly"
      :placeholder="placeholder"
      :status="control.errors || providerError ? 'error' : undefined"
      :value="control.data"
      :options="selectOptions"
      :allow-clear="clearable"
      :loading="dataProvider.loading"
      style="width: 100%"
      v-bind="antdvProps('Select')"
      @update:value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsOneOfEnumControl,
  type RendererProps,
} from '@jsonforms/vue';
import {
  DataProviderKey,
  template as templateFn,
  type DataProvider,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  ControlWrapper,
  determineClearValue,
  useAntdvControl,
} from '@chobantonov/jsonforms-vue-antdv-renderers';
import { Select } from 'ant-design-vue';
import { computed, inject } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const dataProvider = inject<DataProvider | null>(DataProviderKey, null);
const clearValue = determineClearValue('');
const {
  control,
  appliedOptions,
  antdvProps,
  clearable,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useAntdvControl(
  useJsonFormsOneOfEnumControl(props as RendererProps<ControlElement>),
  (value) => (value === null ? clearValue : value),
);

const items = computed(() =>
  Array.isArray(dataProvider?.data) ? dataProvider.data : [],
);
const placeholder = computed(() =>
  dataProvider?.loading
    ? 'Loading...'
    : (appliedOptions.value.placeholder ?? 'Select...'),
);
const providerError = computed(() =>
  dataProvider?.error ? String(dataProvider.error) : '',
);

const renderTemplate = (template: unknown, item: unknown) =>
  typeof template === 'string' && template.length > 0
    ? templateFn(template)(item as object)
    : undefined;

const getItemValue = (item: any) =>
  renderTemplate(control.value.uischema.options?.['item-value'], item) ??
  item?.value ??
  item?.id ??
  item;
const getItemText = (item: any) =>
  String(
    renderTemplate(control.value.uischema.options?.['item-text'], item) ??
      item?.label ??
      item?.text ??
      item?.name ??
      getItemValue(item),
  );
const selectOptions = computed(() =>
  items.value.map((item) => ({
    label: getItemText(item),
    value: String(getItemValue(item)),
  })),
);
</script>
