<template>
  <TemplateLayoutGate :layout="layout" engine="ractive">
    <SharedRactiveTemplateLayout :layout="layout">
      <template #error="{ title, message }">
        <Alert type="error" show-icon :message="title" :description="message" />
      </template>
    </SharedRactiveTemplateLayout>
  </TemplateLayoutGate>
</template>

<script setup lang="ts">
import { rendererProps, useJsonFormsLayout } from '@jsonforms/vue';
import {
  SharedRactiveTemplateLayout,
  TemplateLayoutGate,
  type TemplateLayout,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { Alert } from 'ant-design-vue';

const props = defineProps(rendererProps<TemplateLayout>());
const { layout } = useJsonFormsLayout(props);
</script>
