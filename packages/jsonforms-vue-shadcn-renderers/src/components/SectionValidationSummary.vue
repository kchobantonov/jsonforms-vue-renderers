<template>
  <Summary
    :layout="layout"
    :element="element"
    :item-index="itemIndex"
    :button="Button"
    :button-props="{ variant: 'ghost', size: 'sm', type: 'button' }"
  />
</template>

<script setup lang="ts">
import type { LayoutProps, UISchemaElement } from '@jsonforms/core';
import { SectionValidationSummary as Summary } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';

defineProps<{
  layout: Pick<LayoutProps, 'schema' | 'path' | 'uischema'>;
  element?: UISchemaElement;
  itemIndex?: number;
}>();
</script>
