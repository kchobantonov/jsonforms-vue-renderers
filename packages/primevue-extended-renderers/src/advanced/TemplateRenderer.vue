<template>
  <DispatchRenderer
    v-if="resolvedTemplate"
    :schema="layout.schema"
    :uischema="resolvedTemplate"
    :path="layout.path"
    :enabled="layout.enabled"
    :renderers="layout.renderers"
    :cells="layout.cells"
  />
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
import { computed, provide, ref } from 'vue';
import { TemplateSlotsKey, type TemplateElement } from './types';

const props = defineProps(rendererProps<TemplateElement>());
const { layout } = useJsonFormsLayout(
  props as unknown as RendererProps<Layout>,
);
const jsonforms = useJsonForms();
const suppliedSlots = computed(() =>
  Object.fromEntries(
    ((layout.value.uischema as TemplateElement).elements ?? [])
      .filter((element) => typeof (element as { name?: unknown }).name === 'string')
      .map((element) => [(element as unknown as { name: string }).name, element]),
  ),
);
provide(TemplateSlotsKey, ref(suppliedSlots.value));
const resolvedTemplate = computed<UISchemaElement | undefined>(() => {
  const name = (layout.value.uischema as TemplateElement).name;
  return jsonforms.uischemas?.find(
    (entry) => (entry.uischema as { name?: string }).name === name,
  )?.uischema;
});
</script>
