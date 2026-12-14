<template>
  <TemplateLayoutGate :layout="layout" engine="ractive">
    <VDefaultsProvider :disabled="!vuetifyProps('defaults')" :defaults="vuetifyProps('defaults')">
      <SharedRactiveTemplateLayout :layout="layout">
        <template #error="{ message }">
          <VAlert
            :title="t('TemplateLayoutRenderer.template_error_title', 'Template Error')"
            :text="message"
            type="error"
          />
        </template>
      </SharedRactiveTemplateLayout>
    </VDefaultsProvider>
  </TemplateLayoutGate>
</template>

<script setup lang="ts">
import { rendererProps, useJsonFormsLayout, useTranslator } from '@jsonforms/vue';
import {
  SharedRactiveTemplateLayout,
  TemplateLayoutGate,
  type TemplateLayout,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useVuetifyLayout } from '@jsonforms/vue-vuetify';
import { VAlert, VDefaultsProvider } from 'vuetify/components';

const props = defineProps(rendererProps<TemplateLayout>());
const { layout, vuetifyProps } = useVuetifyLayout(useJsonFormsLayout(props));
const t = useTranslator();
</script>
