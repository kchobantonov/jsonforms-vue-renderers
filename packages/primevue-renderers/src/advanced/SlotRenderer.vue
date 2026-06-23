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
import type { Layout, UISchemaElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsLayout,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, inject } from 'vue';
import { TemplateSlotsKey, type SlotElement } from './types';

const props = defineProps(rendererProps<SlotElement>());
const { layout } = useJsonFormsLayout(
  props as unknown as RendererProps<Layout>,
);
const slots = inject(TemplateSlotsKey, undefined);
const content = computed<UISchemaElement | undefined>(() => {
  const slot = layout.value.uischema as SlotElement;
  const fallback = slot.elements?.[0];
  return slot.name ? slots?.value[slot.name] ?? fallback : fallback;
});
</script>
