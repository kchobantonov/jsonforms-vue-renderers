<template>
  <Summary
    :layout="layout"
    :element="element"
    :item-index="itemIndex"
    :button="VBtn"
    :button-props="{ variant: 'text', size: 'small', type: 'button' }"
  />
</template>

<script setup lang="ts">
import type { LayoutProps, UISchemaElement } from '@jsonforms/core';
import { SectionValidationSummary as Summary } from '@chobantonov/jsonforms-vue-extended-renderers';
import { VBtn } from 'vuetify/components';

defineProps<{
  layout: Pick<LayoutProps, 'schema' | 'path' | 'uischema'>;
  element?: UISchemaElement;
  itemIndex?: number;
}>();
</script>
