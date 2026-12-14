<template>
  <DispatchRenderer
    v-if="layout.visible && content && active(content)"
    :schema="schemaFor(content)"
    :uischema="presentation ?? content"
    :path="layout.path"
    :enabled="layout.enabled"
    :readonly="layout.readonly"
    :renderers="layout.renderers"
    :cells="layout.cells"
  />
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from '../components/ExtendedDispatchRenderer';
import type { Layout } from '@jsonforms/core';
import { rendererProps, useJsonFormsLayout, type RendererProps } from '@jsonforms/vue';
import { computed, inject } from 'vue';
import { projectConditionalLayout } from '@chobantonov/jsonforms-vue-renderer-common';
import { useConditionalFields } from '../util/useConditionalFields';
import { resolveSlotUISchema } from '../core/template';
import { TemplateRenderSlotContentsKey, type SlotElement } from '../core/types';

const props = defineProps(rendererProps<SlotElement>());
const { layout } = useJsonFormsLayout(props as unknown as RendererProps<Layout>);
const { active, schemaFor, boundary } = useConditionalFields(() => layout.value);
const slots = inject(TemplateRenderSlotContentsKey, undefined);
const content = computed(() =>
  resolveSlotUISchema(layout.value.uischema as SlotElement, slots?.value),
);
const presentation = computed(
  () => content.value && projectConditionalLayout(content.value, boundary.value.projection),
);
</script>
