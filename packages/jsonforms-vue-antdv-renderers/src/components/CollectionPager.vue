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
    <template #page-navigation="{ previousLabel, nextLabel, change }">
      <Pagination
        :current="page + 1"
        :total="pageCount"
        :page-size="1"
        :show-size-changer="false"
        show-less-items
        size="small"
        @change="change($event - 1)"
      >
        <template #itemRender="{ type, originalElement }">
          <Button
            v-if="type === 'prev' || type === 'next'"
            :aria-label="type === 'prev' ? previousLabel : nextLabel"
            :disabled="type === 'prev' ? page === 0 : page + 1 >= pageCount"
            size="small"
            type="text"
          >
            <LeftOutlined v-if="type === 'prev'" />
            <RightOutlined v-else />
          </Button>
          <component :is="originalElement" v-else />
        </template>
      </Pagination>
    </template>
  </SharedCollectionPager>
</template>

<script setup lang="ts">
import {
  AdditionalPropertiesPager as SharedCollectionPager,
  type CollectionPagerProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { LeftOutlined, RightOutlined } from '@ant-design/icons-vue';
import { Button, Pagination, Select } from 'ant-design-vue';
import { useId } from 'vue';

defineProps<CollectionPagerProps>();
const sizeId = useId();
const buttons = { component: Button, props: { htmlType: 'button', size: 'small' } };
</script>
