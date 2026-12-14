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
      :disabled="!control.enabled || control.readonly || dataProvider.loading"
      :placeholder="placeholder"
      :status="control.errors || providerError ? 'error' : undefined"
      :value="control.data"
      :options="items"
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
import { rendererProps, useJsonFormsControl, type RendererProps } from '@jsonforms/vue';
import {
  DataProviderKey,
  useDataProviderOptions,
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
} = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>), (value) =>
  value === null ? clearValue : value,
);

const { items, providerError } = useDataProviderOptions(
  dataProvider,
  () => control.value.uischema.options,
);
const placeholder = computed(() =>
  dataProvider?.loading ? 'Loading...' : (appliedOptions.value.placeholder ?? 'Select...'),
);
</script>
