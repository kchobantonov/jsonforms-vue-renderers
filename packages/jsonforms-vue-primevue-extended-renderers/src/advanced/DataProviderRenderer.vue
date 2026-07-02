<template>
  <template
    v-for="(element, index) in elements"
    :key="`${layout.path}-${index}`"
  >
    <DispatchRenderer
      :schema="layout.schema"
      :uischema="element"
      :path="layout.path"
      :enabled="layout.enabled"
      :renderers="layout.renderers"
      :cells="layout.cells"
    />
  </template>
</template>

<script setup lang="ts">
import type { Layout, UISchemaElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonForms,
  useJsonFormsLayout,
  type RendererProps,
} from '@jsonforms/vue';
import {
  DataProviderKey,
  getTemplateContextValue,
  template as templateFn,
  type DataProvider,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { computed, provide, reactive, watch } from 'vue';
import { useFormContext } from './composition';

interface DataProviderElement extends Layout {
  type: 'DataProvider';
  url?: string;
  elements: UISchemaElement[];
}

const props = defineProps(rendererProps<Layout>());
const { layout } = useJsonFormsLayout(props as RendererProps<Layout>);
const jsonforms = useJsonForms();
const formContext = useFormContext(true);
const dataProvider = reactive<DataProvider>({
  loading: false,
  data: undefined,
  error: undefined,
});
let requestId = 0;

const elements = computed(
  () => (layout.value.uischema as DataProviderElement).elements ?? [],
);
const url = computed(() => {
  const value = (layout.value.uischema as DataProviderElement).url;
  if (!value) return value;

  return templateFn(value, {
    imports: {
      data: jsonforms.core?.data,
      context: getTemplateContextValue(formContext),
      config: layout.value.config,
    },
  })();
});

watch(
  url,
  async (nextUrl) => {
    const currentRequest = ++requestId;
    dataProvider.loading = true;
    dataProvider.error = undefined;

    if (!nextUrl) {
      dataProvider.data = undefined;
      dataProvider.loading = false;
      return;
    }

    try {
      const response = await fetch(nextUrl);
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }
      const payload = await response.json();
      if (currentRequest === requestId) {
        dataProvider.data = payload;
      }
    } catch (error) {
      if (currentRequest === requestId) {
        dataProvider.error = error;
        dataProvider.data = undefined;
      }
    } finally {
      if (currentRequest === requestId) {
        dataProvider.loading = false;
      }
    }
  },
  { immediate: true },
);

provide(DataProviderKey, dataProvider);
</script>
