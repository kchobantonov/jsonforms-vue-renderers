<template>
  <ControlWrapper
    v-if="dataProvider"
    v-bind="{ ...controlWrapper, errors: providerError || controlWrapper.errors }"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <ClearableField
      select
      :show="clearable && control.data !== undefined && control.data !== ''"
      :disabled="!control.enabled || control.readonly || dataProvider.loading"
      @clear="onChange(clearValue)"
    >
      <Select
        :model-value="control.data"
        :disabled="!control.enabled || control.readonly || dataProvider.loading"
        v-bind="shadcnProps('SelectRoot')"
        @update:model-value="onChange"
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
import {
  DataProviderKey,
  useDataProviderOptions,
  type DataProvider,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { computed, inject } from 'vue';

const props = defineProps(rendererProps<ControlElement>());
const dataProvider = inject<DataProvider | null>(DataProviderKey, null);
const clearValue = determineClearValue('');
const {
  control,
  appliedOptions,
  controlWrapper,
  handleBlur,
  handleFocus,
  clearable,
  onChange,
  shadcnProps,
  styles,
} = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>), (value) =>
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
