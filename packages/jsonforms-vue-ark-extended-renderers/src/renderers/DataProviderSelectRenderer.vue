<template>
  <ControlWrapper
    v-if="dataProvider"
    v-bind="{ ...controlWrapper, errors: providerError || controlWrapper.errors }"
    :styles="styles"
    :applied-options="appliedOptions"
  >
    <SelectRoot
      :collection="collection"
      :value="selectedValue"
      :disabled="!control.enabled || control.readonly || dataProvider.loading"
      v-bind="arkProps('SelectRoot')"
      @value-change="onValueChange"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <SelectTrigger
        :id="`${control.id}-input`"
        class="jsonforms-ark-select-trigger"
        :aria-invalid="!!control.errors || !!providerError"
        v-bind="arkProps('SelectTrigger')"
      >
        <SelectValueText :placeholder="placeholder" />
      </SelectTrigger>
      <SelectPositioner>
        <SelectContent class="jsonforms-ark-select-content">
          <SelectList>
            <SelectItem
              v-for="item in items"
              :key="String(getItemValue(item))"
              :item="{ label: getItemText(item), value: String(getItemValue(item)) }"
              class="jsonforms-ark-select-item"
            >
              <SelectItemText>{{ getItemText(item) }}</SelectItemText>
            </SelectItem>
          </SelectList>
        </SelectContent>
      </SelectPositioner>
    </SelectRoot>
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
import { computed, inject } from 'vue';
import {
  ControlWrapper,
  determineClearValue,
  useArkControl,
} from '@chobantonov/jsonforms-vue-ark-renderers';

const props = defineProps(rendererProps<ControlElement>());
const dataProvider = inject<DataProvider | null>(DataProviderKey, null);
const clearValue = determineClearValue('');
const {
  control,
  appliedOptions,
  arkProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useArkControl(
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
const collection = computed(() =>
  createListCollection({
    items: items.value.map((item) => ({
      label: getItemText(item),
      value: String(getItemValue(item)),
    })),
  }),
);
const selectedValue = computed(() =>
  control.value.data === undefined ? undefined : [String(control.value.data)],
);

const onValueChange = (details: { value?: string[] }) => {
  const [value] = details.value ?? [];
  onChange(value ?? null);
};
</script>
