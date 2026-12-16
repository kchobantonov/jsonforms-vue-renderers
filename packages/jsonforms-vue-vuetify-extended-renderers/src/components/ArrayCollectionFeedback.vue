<template>
  <CollectionFeedback
    :summary-button="VBtn"
    :summary-button-props="{ variant: 'text', size: 'small', type: 'button' }"
    :control="control"
    :reveal="reveal"
  />
</template>

<script setup lang="ts">
import { CollectionFeedback } from '@chobantonov/jsonforms-vue-extended-renderers';
import { VBtn } from 'vuetify/components';

defineProps<{
  control: InstanceType<typeof CollectionFeedback>['$props']['control'];
  reveal: (index: number) => unknown;
}>();
</script>
