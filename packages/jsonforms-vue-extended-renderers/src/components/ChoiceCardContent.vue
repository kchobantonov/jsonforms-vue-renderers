<template>
  <div v-if="layout" class="jsonforms-card-layout" :class="{ 'jsonforms-card-row': horizontal }">
    <ChoiceCardContent
      v-for="(child, index) in layout"
      :key="index"
      :content="child"
      :config="config"
    />
  </div>
  <img v-else-if="image" :src="image" alt="" loading="lazy" />
  <MarkupText
    v-else-if="text"
    class="jsonforms-card-markup"
    :text="text"
    :options="{ ...content.options, typography: false }"
    :config="config"
    :interactive="false"
  />
</template>

<script setup lang="ts">
import { type UISchemaElement } from '@jsonforms/core';
import { useTranslator } from '@jsonforms/vue';
import { computed } from 'vue';
import MarkupText from './MarkupText';
import {
  presentationUrl,
  presentationWarning,
  watchUIDiagnostics,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<{
  content: UISchemaElement & {
    elements?: UISchemaElement[];
    text?: string;
    i18n?: string;
    src?: string;
  };
  config?: Record<string, any>;
}>();
const t = useTranslator();
const layout = computed(() => props.content.elements);
const horizontal = computed(() => props.content.type === 'HorizontalLayout');
const text = computed(() => {
  if (props.content.type !== 'Label') return '';
  const fallback = props.content.text ?? '';
  return props.content.i18n ? t.value(`${props.content.i18n}.text`, fallback) : fallback;
});
const imageSource = computed(() =>
  props.content.type === 'ImageView'
    ? (props.content.src ?? props.content.options?.src)
    : undefined,
);
const image = computed(() =>
  presentationUrl(imageSource.value, props.config?.jsonformsExtended?.security?.urlPolicy, 'image'),
);
watchUIDiagnostics(() =>
  imageSource.value && !image.value
    ? [presentationWarning('image.urlPolicy', 'The card image was blocked by the URL policy.')]
    : [],
);
</script>
