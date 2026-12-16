<template>
  <div v-if="layout" class="jsonforms-card-layout" :class="{ 'jsonforms-card-row': horizontal }">
    <ChoiceCardContent
      v-for="(child, index) in layout"
      :key="index"
      :content="child"
      :presentation-context="presentationContext"
    />
  </div>
  <ImageViewRenderer
    v-else-if="content.type === 'ImageView'"
    :uischema="content"
    v-bind="presentationContext"
    decorative
  />
  <MarkupLabelRenderer
    v-else-if="label"
    :uischema="label"
    v-bind="presentationContext"
    presentation-only
  />
</template>

<script setup lang="ts">
import type { LabelElement, UISchemaElement } from '@jsonforms/core';
import type { RendererProps } from '@jsonforms/vue';
import { computed } from 'vue';
import ImageViewRenderer from '../renderers/ImageViewRenderer.vue';
import MarkupLabelRenderer from '../renderers/MarkupLabelRenderer.vue';

const props = defineProps<{
  content: UISchemaElement & {
    elements?: UISchemaElement[];
    text?: string;
  };
  presentationContext: Pick<RendererProps, 'schema' | 'path'>;
}>();
const layout = computed(() => props.content.elements);
const horizontal = computed(() => props.content.type === 'HorizontalLayout');
const label = computed<LabelElement | undefined>(() =>
  props.content.type === 'Label'
    ? { ...props.content, type: 'Label', text: props.content.text ?? '' }
    : undefined,
);
</script>
