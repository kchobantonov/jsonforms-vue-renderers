<template>
  <SectionDataIndicator v-if="hasData" />
  <ContainerValidationIndicator
    v-if="showValidation"
    :element="layout.uischema"
    :path="layout.path"
  />
</template>

<script setup lang="ts">
import type { LayoutProps } from '@jsonforms/core';
import ContainerValidationIndicator from './ContainerValidationIndicator.vue';
import SectionDataIndicator from './SectionDataIndicator.vue';

withDefaults(
  defineProps<{
    layout: Pick<LayoutProps, 'uischema' | 'path'>;
    hasData: boolean;
    showValidation?: boolean;
  }>(),
  { showValidation: true },
);
</script>
