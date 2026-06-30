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
import type { Layout } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonForms,
  useJsonFormsLayout,
  type RendererProps,
} from '@jsonforms/vue';
import {
  mergeTemplateSlotContents,
  resolveTemplateUISchema,
  TemplateRenderSlotContentsKey,
  toTemplateSlotContents,
  type TemplateElement,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { computed, inject, provide } from 'vue';

const props = defineProps(rendererProps<TemplateElement>());
const { layout } = useJsonFormsLayout(
  props as unknown as RendererProps<Layout>,
);
const jsonforms = useJsonForms();
const ownSlotContents = computed(() =>
  toTemplateSlotContents((layout.value.uischema as TemplateElement).elements),
);
const parentSlotContents = inject(TemplateRenderSlotContentsKey, undefined);
const slotContents = computed(() =>
  mergeTemplateSlotContents(parentSlotContents?.value, ownSlotContents.value),
);
provide(TemplateRenderSlotContentsKey, slotContents);
const resolvedTemplate = computed(() =>
  resolveTemplateUISchema(
    jsonforms.uischemas,
    layout.value.uischema as TemplateElement,
  ),
);
</script>
