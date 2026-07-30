import type {
  JsonFormsI18nState,
  JsonFormsCellRendererRegistryEntry,
  JsonFormsRendererRegistryEntry,
  JsonSchema,
  UISchemaElement,
} from '@jsonforms/core';
import type Ajv from 'ajv';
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
  cells?: JsonFormsCellRendererRegistryEntry[],
  ajv?: Ajv,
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
      cells: cells ? markRaw(cells) : undefined,
      i18n,
      ajv,
    },
    attachTo: document.body,
  });
};
