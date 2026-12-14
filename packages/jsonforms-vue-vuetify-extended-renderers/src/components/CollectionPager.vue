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
  </SharedCollectionPager>
</template>

<script setup lang="ts">
import {
  AdditionalPropertiesPager as SharedCollectionPager,
  type CollectionPagerProps,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { VBtn, VSelect } from 'vuetify/components';

defineProps<CollectionPagerProps>();
const buttons = { component: VBtn, props: { type: 'button', variant: 'outlined', size: 'small' } };
</script>
