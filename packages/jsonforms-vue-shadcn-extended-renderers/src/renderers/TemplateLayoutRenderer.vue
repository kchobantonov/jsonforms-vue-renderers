<template>
  <TemplateLayoutGate :layout="layout" engine="ractive">
    <SharedRactiveTemplateLayout :layout="layout">
      <template #error="{ title, message }">
        <Alert variant="destructive">
          <AlertTitle>{{ title }}</AlertTitle>
          <AlertDescription>{{ message }}</AlertDescription>
        </Alert>
      </template>
    </SharedRactiveTemplateLayout>
  </TemplateLayoutGate>
</template>

<script setup lang="ts">
import { rendererProps, useJsonFormsLayout } from '@jsonforms/vue';
import { Alert, AlertDescription, AlertTitle } from '@jsonforms-vue-shadcn-ui/alert';
import {
  SharedRactiveTemplateLayout,
  TemplateLayoutGate,
  type TemplateLayout,
} from '@chobantonov/jsonforms-vue-extended-renderers';

const props = defineProps(rendererProps<TemplateLayout>());
const { layout } = useJsonFormsLayout(props);
</script>
