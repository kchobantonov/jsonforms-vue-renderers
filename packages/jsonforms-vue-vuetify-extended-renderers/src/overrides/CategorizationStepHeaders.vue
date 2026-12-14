<template>
  <VStepperHeader>
    <template v-for="({ category, key }, index) in categories" :key="key">
      <VStepperItem :value="key" editable>
        <template #icon>{{ index + 1 }}</template>
        {{ category.label }}
        <ContainerValidationIndicator :element="category.uischema" :path="layout.path" />
      </VStepperItem>
      <VDivider v-if="index < categories.length - 1" />
    </template>
  </VStepperHeader>
</template>

<script setup lang="ts">
import { ContainerValidationIndicator } from '@chobantonov/jsonforms-vue-extended-renderers';
import { VDivider, VStepperHeader, VStepperItem } from 'vuetify/components';
import type { useVuetifyCategories } from './useVuetifyCategories';

const props = defineProps<{ state: ReturnType<typeof useVuetifyCategories> }>();
const { layout, categories } = props.state;
</script>
