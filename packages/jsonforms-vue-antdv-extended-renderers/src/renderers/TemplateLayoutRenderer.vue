<template>
  <TemplateLayoutGate :layout="layout" engine="ractive">
    <SharedRactiveTemplateLayout :layout="layout">
      <template #error="{ message }">
        <Alert
          type="error"
          show-icon
          :message="`${t('TemplateLayoutRenderer.template_error_title', 'Template Error')}: ${message}`"
        />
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
import { Alert } from 'ant-design-vue';

const props = defineProps(rendererProps<TemplateLayout>());
const { layout } = useJsonFormsLayout(props);
const t = useTranslator();
</script>
