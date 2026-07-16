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
      <SelectRoot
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
        <SelectPortal>
          <SelectContent class="jsonforms-shadcn-select-content">
            <SelectViewport>
              <SelectItem
                v-for="item in items"
                :key="String(getItemValue(item))"
                :value="String(getItemValue(item))"
                class="jsonforms-shadcn-select-item"
              >
                <SelectItemText>{{ getItemText(item) }}</SelectItemText>
              </SelectItem>
            </SelectViewport>
          </SelectContent>
        </SelectPortal>
      </SelectRoot>
    </ClearableField>
  </ControlWrapper>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsOneOfEnumControl, type RendererProps } from '@jsonforms/vue';
import {
  ControlWrapper,
  ClearableField,
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
  determineClearValue,
  useShadcnControl,
} from '@chobantonov/jsonforms-vue-shadcn-renderers';
import {
  DataProviderKey,
  template as templateFn,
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
} = useShadcnControl(
  useJsonFormsOneOfEnumControl(props as RendererProps<ControlElement>),
  (value) => (value === null ? clearValue : value),
);

const items = computed(() => (Array.isArray(dataProvider?.data) ? dataProvider.data : []));
const placeholder = computed(() =>
  dataProvider?.loading ? 'Loading...' : (appliedOptions.value.placeholder ?? 'Select...'),
);
const providerError = computed(() => (dataProvider?.error ? String(dataProvider.error) : ''));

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
</script>
