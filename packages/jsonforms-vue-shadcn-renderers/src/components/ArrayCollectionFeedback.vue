<template>
  <CollectionFeedback
    :control="control"
    :reveal="reveal"
    :summary-button="Button"
    :summary-button-props="buttonProps"
  />
</template>

<script setup lang="ts">
import { CollectionFeedback } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button } from '@jsonforms-vue-shadcn-ui/button';

defineProps<{
  control: InstanceType<typeof CollectionFeedback>['$props']['control'];
  reveal: (index: number) => unknown;
}>();
const buttonProps = { variant: 'ghost', size: 'sm', type: 'button' } as const;
</script>
