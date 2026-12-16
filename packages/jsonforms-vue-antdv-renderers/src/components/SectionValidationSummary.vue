<template>
  <Summary
    :layout="layout"
    :element="element"
    :item-index="itemIndex"
    :button="Button"
    :button-props="{ type: 'link', size: 'small', htmlType: 'button' }"
  />
</template>

<script setup lang="ts">
import type { LayoutProps, UISchemaElement } from '@jsonforms/core';
import { SectionValidationSummary as Summary } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button } from 'ant-design-vue';

defineProps<{
  layout: Pick<LayoutProps, 'schema' | 'path' | 'uischema'>;
  element?: UISchemaElement;
  itemIndex?: number;
}>();
</script>
