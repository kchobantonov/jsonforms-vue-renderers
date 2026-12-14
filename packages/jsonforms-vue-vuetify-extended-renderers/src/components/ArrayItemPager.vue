<template>
  <CollectionPager
    v-bind="model.pagerProps.value"
    :button="buttons"
    @page="model.goToPage"
    @size="model.changePageSize"
    @issue="model.revealIssue"
  >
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
  </CollectionPager>
</template>

<script setup lang="ts">
import {
  AdditionalPropertiesPager as CollectionPager,
  type useArrayItems,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { VBtn, VSelect } from 'vuetify/components';

defineProps<{ model: ReturnType<typeof useArrayItems> }>();
const buttons = { component: VBtn, props: { type: 'button', variant: 'outlined', size: 'small' } };
</script>
