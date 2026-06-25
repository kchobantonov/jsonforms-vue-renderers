import type {
  JsonFormsI18nState,
  JsonFormsRendererRegistryEntry,
  JsonSchema,
  UISchemaElement,
} from '@jsonforms/core';
import { mount } from '@vue/test-utils';
import TestComponent from './TestComponent.vue';
import PrimeVue from 'primevue/config';
import { markRaw } from 'vue';

export const mountJsonForms = (
  data: any,
  schema: JsonSchema,
  renderers: JsonFormsRendererRegistryEntry[],
  uischema?: UISchemaElement,
  config?: any,
  i18n?: JsonFormsI18nState,
) => {
  return mount(TestComponent, {
    global: {
      plugins: [PrimeVue],
    },
    props: {
      data,
      schema,
      uischema,
      config,
      renderers: markRaw(renderers),
      i18n,
    },
    attachTo: document.body,
  });
};
