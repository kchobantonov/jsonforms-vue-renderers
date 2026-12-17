<template>
  <VStepperHeader>
    <template v-for="({ category, key }, index) in categories" :key="key">
      <VStepperItem :value="key" editable>
        <template #icon>{{ index + 1 }}</template>
        {{ category.label }}
        <CategoryValidationIndicator
          :element="category.uischema"
          :path="layout.path"
          :schema="layout.schema"
        />
      </VStepperItem>
      <VDivider v-if="index < categories.length - 1" />
    </template>
  </VStepperHeader>
</template>

<script setup lang="ts">
import CategoryValidationIndicator from '../components/CategoryValidationIndicator.vue';
import { VDivider, VStepperHeader, VStepperItem } from 'vuetify/components';
import type { useVuetifyCategories } from './useVuetifyCategories';

const props = defineProps<{ state: ReturnType<typeof useVuetifyCategories> }>();
const { layout, categories } = props.state;
</script>
