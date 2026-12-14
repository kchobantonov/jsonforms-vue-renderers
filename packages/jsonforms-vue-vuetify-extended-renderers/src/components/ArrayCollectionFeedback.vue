<template>
  <CollectionFeedback :control="control" :reveal="reveal">
    <template #reveal="{ label, reveal: openItem }">
      <VBtn type="button" variant="text" size="small" @click="openItem">{{ label }}</VBtn>
    </template>
  </CollectionFeedback>
</template>

<script setup lang="ts">
import { CollectionFeedback } from '@chobantonov/jsonforms-vue-extended-renderers';
import { VBtn } from 'vuetify/components';

defineProps<{
  control: InstanceType<typeof CollectionFeedback>['$props']['control'];
  reveal: (index: number) => unknown;
}>();
</script>
