<template>
  <SharedCollectionPager v-bind="$props" :button="buttons">
    <template #size-control="{ label, value, sizes, change }">
      <VSelect
        :aria-label="label"
        :model-value="value"
        :items="sizes"
        density="compact"
        hide-details
        @update:model-value="change(Number($event))"
      />
    </template>
    <template #page-navigation="{ previousLabel, nextLabel, pageLabel, change }">
      <VPagination
        tag="div"
        role="group"
        :model-value="page + 1"
        :length="pageCount"
        :previous-aria-label="previousLabel"
        :next-aria-label="nextLabel"
        :page-aria-label="pageLabel('{0}')"
        :current-page-aria-label="pageLabel('{0}')"
        density="compact"
        size="small"
        :total-visible="3"
        @update:model-value="change($event - 1)"
      />
    </template>
  </SharedCollectionPager>
</template>

<script setup lang="ts">
import {
  AdditionalPropertiesPager as SharedCollectionPager,
  type CollectionPagerProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { VBtn, VPagination, VSelect } from 'vuetify/components';

defineProps<CollectionPagerProps>();
const buttons = { component: VBtn, props: { type: 'button', variant: 'outlined', size: 'small' } };
</script>
