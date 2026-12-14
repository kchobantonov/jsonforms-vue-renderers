<template>
  <SharedCollectionPager v-bind="$props" :button="buttons">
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
  </SharedCollectionPager>
</template>

<script setup lang="ts">
import {
  AdditionalPropertiesPager as SharedCollectionPager,
  type CollectionPagerProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button, Select } from 'ant-design-vue';
import { useId } from 'vue';

defineProps<CollectionPagerProps>();
const sizeId = useId();
const buttons = { component: Button, props: { htmlType: 'button', size: 'small' } };
</script>
