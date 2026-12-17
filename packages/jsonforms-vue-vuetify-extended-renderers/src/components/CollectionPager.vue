<template>
  <SharedCollectionPager v-bind="$props" :button="buttons" show-navigation-with-size>
    <template #size-control="{ label, value, sizes, change }">
      <div class="d-inline-flex align-center ga-2">
        <VLabel :for="sizeId" :text="label" />
        <VSelect
          :id="sizeId"
          :aria-label="label"
          :model-value="value"
          :items="sizes"
          width="6rem"
          density="compact"
          variant="outlined"
          hide-details
          @update:model-value="change(Number($event))"
        />
      </div>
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
        :total-visible="pageCount === 1 ? 0 : undefined"
        density="comfortable"
        rounded="circle"
        show-first-last-page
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
import { useId } from 'vue';
import { VBtn, VLabel, VPagination, VSelect } from 'vuetify/components';

defineProps<CollectionPagerProps>();
const sizeId = useId();
const buttons = { component: VBtn, props: { type: 'button', variant: 'outlined', size: 'small' } };
</script>
