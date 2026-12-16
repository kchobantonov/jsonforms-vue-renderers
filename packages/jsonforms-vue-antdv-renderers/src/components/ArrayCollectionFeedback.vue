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
import { Button } from 'ant-design-vue';

defineProps<{
  control: InstanceType<typeof CollectionFeedback>['$props']['control'];
  reveal: (index: number) => unknown;
}>();
const buttonProps = { type: 'link', size: 'small', htmlType: 'button' } as const;
</script>
