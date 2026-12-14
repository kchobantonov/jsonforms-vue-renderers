<template>
  <CollectionPager
    v-bind="model.pagerProps.value"
    :button="buttons"
    @page="model.goToPage"
    @size="model.changePageSize"
    @issue="model.revealIssue"
  >
    <template #size-control="{ label, value, sizes, change }">
      <label :for="sizeId">{{ label }}</label>
      <Select
        :id="sizeId"
        :value="value"
        :options="sizes.map((size) => ({ label: String(size), value: size }))"
        size="small"
        @update:value="change(Number($event))"
      />
    </template>
  </CollectionPager>
</template>

<script setup lang="ts">
import {
  AdditionalPropertiesPager as CollectionPager,
  type useArrayItems,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button, Select } from 'ant-design-vue';
import { useId } from 'vue';

defineProps<{ model: ReturnType<typeof useArrayItems> }>();
const sizeId = useId();
const buttons = { component: Button, props: { htmlType: 'button', size: 'small' } };
</script>
