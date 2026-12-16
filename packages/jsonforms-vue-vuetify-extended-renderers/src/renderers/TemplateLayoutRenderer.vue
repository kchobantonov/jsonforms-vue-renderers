<template>
  <TemplateLayoutGate :layout="layout" engine="ractive">
    <VDefaultsProvider :disabled="!vuetifyProps('defaults')" :defaults="vuetifyProps('defaults')">
      <SharedRactiveTemplateLayout :layout="layout">
        <template #error="{ title, message }">
          <VAlert :title="title" :text="message" type="error" role="alert" />
        </template>
      </SharedRactiveTemplateLayout>
    </VDefaultsProvider>
  </TemplateLayoutGate>
</template>

<script setup lang="ts">
import { rendererProps, useJsonFormsLayout } from '@jsonforms/vue';
import {
  SharedRactiveTemplateLayout,
  TemplateLayoutGate,
  type TemplateLayout,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useVuetifyLayout } from '@jsonforms/vue-vuetify';
import { VAlert, VDefaultsProvider } from 'vuetify/components';

const props = defineProps(rendererProps<TemplateLayout>());
const { layout, vuetifyProps } = useVuetifyLayout(useJsonFormsLayout(props));
</script>
