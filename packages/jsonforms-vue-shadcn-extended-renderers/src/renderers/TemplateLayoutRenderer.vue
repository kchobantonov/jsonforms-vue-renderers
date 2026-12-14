<template>
  <TemplateLayoutGate :layout="layout" engine="ractive">
    <SharedRactiveTemplateLayout :layout="layout">
      <template #error="{ message }">
        <div class="jsonforms-shadcn-template-error" role="alert">
          {{ t('TemplateLayoutRenderer.template_error_title', 'Template Error') }}: {{ message }}
        </div>
      </template>
    </SharedRactiveTemplateLayout>
  </TemplateLayoutGate>
</template>

<script setup lang="ts">
import { rendererProps, useJsonFormsLayout, useTranslator } from '@jsonforms/vue';
import {
  SharedRactiveTemplateLayout,
  TemplateLayoutGate,
  type TemplateLayout,
} from '@chobantonov/jsonforms-vue-extended-renderers';

const props = defineProps(rendererProps<TemplateLayout>());
const { layout } = useJsonFormsLayout(props);
const t = useTranslator();
</script>

<style scoped>
.jsonforms-shadcn-template-error {
  border: 1px solid var(--jsonforms-shadcn-danger, #dc2626);
  border-radius: 6px;
  color: var(--jsonforms-shadcn-danger, #dc2626);
  margin-block: 0.5rem;
  padding: 0.65rem 0.75rem;
}
</style>
