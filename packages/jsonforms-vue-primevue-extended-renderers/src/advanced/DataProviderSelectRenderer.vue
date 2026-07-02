<template>
  <ControlWrapper
    v-if="dataProvider"
    v-bind="{ ...controlWrapper, errors: providerError || controlWrapper.errors }"
    :styles="styles"
    :is-focused="isFocused"
    :applied-options="appliedOptions"
  >
    <Select
      :id="`${control.id}-input`"
      :class="styles.control.input"
      :disabled="!control.enabled || control.readonly"
      :placeholder="placeholder"
      :invalid="!!control.errors || !!providerError"
      :model-value="control.data"
      :options="selectOptions"
      option-label="label"
      option-value="value"
      :loading="dataProvider.loading"
      :show-clear="clearable"
      fluid
      append-to="self"
      v-bind="primevueProps('Select')"
      @update:model-value="onChange"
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
  usePrimeVueControl,
} from '@chobantonov/jsonforms-vue-primevue-renderers';
import Select from 'primevue/select';
import { computed, inject } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const dataProvider = inject<DataProvider | null>(DataProviderKey, null);
const clearValue = determineClearValue('');
const {
  control,
  appliedOptions,
  clearable,
  controlWrapper,
  handleBlur,
  handleFocus,
  isFocused,
  onChange,
  primevueProps,
  styles,
} = usePrimeVueControl(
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
