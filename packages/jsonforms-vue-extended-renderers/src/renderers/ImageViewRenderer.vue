<template>
  <img v-if="layout.visible && src" :src="src" :alt="alt" :style="imageStyle" />
</template>

<script setup lang="ts">
import { composePaths, Resolve, toDataPath, type Layout } from '@jsonforms/core';
import {
  rendererProps,
  useJsonForms,
  useJsonFormsLayout,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { computed } from 'vue';
import {
  presentationUrl,
  presentationWarning,
  watchUIDiagnostics,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps(rendererProps<Layout>());
const { layout } = useJsonFormsLayout(props as RendererProps<Layout>);
const form = useJsonForms();
const t = useTranslator();
const image = computed(
  () =>
    layout.value.uischema as Layout & {
      src?: unknown;
      scope?: string;
      alt?: string;
      i18n?: string;
    },
);
const scopedSchema = computed(() =>
  image.value.scope === undefined || image.value.src !== undefined
    ? undefined
    : Resolve.schema(
        layout.value.schema,
        image.value.scope,
        form.core?.schema ?? layout.value.schema,
      ),
);
const source = computed(() => {
  const { src, scope, options } = image.value;
  if (src !== undefined) return src;
  if (typeof scope === 'string')
    return Resolve.data(form.core?.data, composePaths(layout.value.path, toDataPath(scope)));
  return options?.src === undefined ? layout.value.config?.src : options.src;
});
const wrongSchema = computed(() => {
  const type = scopedSchema.value?.type;
  return type !== undefined && !(Array.isArray(type) ? type.includes('string') : type === 'string');
});
const src = computed(() =>
  wrongSchema.value
    ? undefined
    : presentationUrl(
        source.value,
        layout.value.config?.jsonformsExtended?.security?.urlPolicy,
        'image',
      ),
);
const alt = computed(() => {
  const { alt, i18n, options } = image.value;
  const inherited = options?.alt === undefined ? layout.value.config?.alt : options.alt;
  const fallback = alt ?? (typeof inherited === 'string' ? inherited : '');
  return i18n ? (t.value(`${i18n}.alt`, fallback) ?? fallback) : fallback;
});
const imageStyle = computed(() => {
  const width = image.value.options?.width;
  return {
    maxWidth: '100%',
    height: 'auto',
    width: typeof width === 'number' ? `${width}px` : typeof width === 'string' ? width : undefined,
  };
});
watchUIDiagnostics(() => {
  if (!layout.value.visible) return [];
  const value = source.value;
  if (wrongSchema.value)
    return [presentationWarning('image.scopeType', 'The image scope must allow strings.')];
  if (value === undefined || value === '') return [];
  if (typeof value !== 'string')
    return [presentationWarning('image.sourceType', 'The image source must be a string.')];
  if (!src.value)
    return [presentationWarning('image.urlPolicy', 'The image was blocked by the URL policy.')];
  return [];
});
</script>
