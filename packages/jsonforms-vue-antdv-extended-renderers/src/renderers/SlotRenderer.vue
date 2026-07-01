<template>
  <DispatchRenderer
    v-if="content"
    :schema="layout.schema"
    :uischema="content"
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
  useJsonFormsLayout,
  type RendererProps,
} from '@jsonforms/vue';
import {
  resolveSlotUISchema,
  TemplateRenderSlotContentsKey,
  type SlotElement,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { computed, inject } from 'vue';

const props = defineProps(rendererProps<SlotElement>());
const { layout } = useJsonFormsLayout(
  props as unknown as RendererProps<Layout>,
);
const slots = inject(TemplateRenderSlotContentsKey, undefined);
const content = computed(() =>
  resolveSlotUISchema(layout.value.uischema as SlotElement, slots?.value),
);
</script>
