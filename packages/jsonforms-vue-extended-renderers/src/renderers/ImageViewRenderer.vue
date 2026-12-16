<template>
  <template v-if="layout.visible">
    <img
      v-if="src && !failed"
      :key="src"
      :src="src"
      :alt="decorative ? '' : alt"
      :loading="decorative ? 'lazy' : undefined"
      :style="imageStyle"
      @error="onImageError"
    />
    <slot v-else-if="feedback && !decorative" name="unavailable" :message="feedback">
      <div role="alert">{{ feedback }}</div>
    </slot>
  </template>
</template>

<script setup lang="ts">
import { Resolve, toDataPathSegments, type Layout } from '@jsonforms/core';
import {
  rendererProps,
  useJsonForms,
  useJsonFormsLayout,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { computed, ref, watch } from 'vue';
import {
  ownsProperty,
  presentationUrl,
  presentationWarning,
  watchUIDiagnostics,
  type UIDiagnostic,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { imageScopePermitsString, resolveImageScope } from '../util/imageScope';

const props = defineProps({ ...rendererProps(), decorative: Boolean });
const { layout } = useJsonFormsLayout(props as RendererProps<Layout>);
const form = useJsonForms();
const t = useTranslator();
const image = computed(
  () =>
    layout.value.uischema as Layout & {
      src?: unknown;
      scope?: string;
      alt?: unknown;
      i18n?: string;
    },
);
const authoredSource = computed(() => {
  const { src, scope, options } = image.value;
  if (src !== undefined) return src;
  if (scope === undefined)
    return options?.src === undefined ? layout.value.config?.src : options.src;
});
const scope = computed(() => (image.value.src === undefined ? image.value.scope : undefined));
const wrongSchema = computed(() => {
  if (scope.value === undefined) return false;
  if (typeof scope.value !== 'string') return true;
  const root = form.core?.schema ?? layout.value.schema;
  return !imageScopePermitsString(resolveImageScope(layout.value.schema, scope.value, root), root);
});

const source = computed(() => {
  if (typeof scope.value !== 'string' || wrongSchema.value) return authoredSource.value;
  const data = Resolve.data(form.core?.data, layout.value.path);
  return toDataPathSegments(scope.value).reduce<unknown>((value, key) => {
    if (value !== null && typeof value === 'object' && ownsProperty(value, key))
      return (value as Record<string, unknown>)[key];
  }, data);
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
const failed = ref(false);
watch([src, () => layout.value.visible], () => (failed.value = false));

function onImageError(event: Event) {
  const element = event.currentTarget as HTMLImageElement;
  if (element.isConnected && element.getAttribute('src') === src.value) failed.value = true;
}
const authoredAlt = computed(() => {
  const { alt, options } = image.value;
  const inherited = options?.alt === undefined ? layout.value.config?.alt : options.alt;
  return alt === undefined ? inherited : alt;
});
const alt = computed(() => {
  const fallback = typeof authoredAlt.value === 'string' ? authoredAlt.value : '';
  const key = image.value.i18n;
  return key ? (t.value(`${key}.alt`, fallback) ?? fallback) : fallback;
});
const imageStyle = computed(() => {
  const width = image.value.options?.width;
  return {
    maxWidth: '100%',
    height: 'auto',
    width: typeof width === 'number' ? `${width}px` : typeof width === 'string' ? width : undefined,
  };
});
const sourceDiagnostic = computed(() => {
  const value = source.value;
  if (wrongSchema.value)
    return presentationWarning('image.scopeNotString', 'The image scope must allow strings.');
  if (value === undefined && scope.value === undefined)
    return presentationWarning('image.noSource', 'ImageView requires a source or scope.');
  if (value === undefined || value === '') return;
  if (typeof value !== 'string')
    return presentationWarning('image.nonStringSource', 'The image source must be a string.');
  if (!src.value)
    return presentationWarning('image.urlRefused', 'The image was blocked by the URL policy.');
  if (failed.value)
    return presentationWarning('image.loadFailed', 'The image could not be loaded.');
});

const feedback = computed(() => {
  const issue = sourceDiagnostic.value;
  if (!issue) return;
  const [key, fallback] = imageFeedback[issue.code] ?? [
    'image.configurationWarning',
    'This image needs a valid image address.',
  ];
  const message = t.value(key, fallback, { uischema: image.value }) ?? fallback;
  return [alt.value, message].filter(Boolean).join(' ');
});

watchUIDiagnostics(() => {
  if (!layout.value.visible) return [];
  const diagnostics: UIDiagnostic[] = [];
  if (typeof authoredAlt.value !== 'string')
    diagnostics.push(
      presentationWarning(
        'image.missingAlt',
        'ImageView requires alt text. Use an empty string for decorative images.',
      ),
    );
  const diagnostic = sourceDiagnostic.value;
  if (diagnostic) diagnostics.push(diagnostic);
  return diagnostics;
});

const imageFeedback: Record<string, [string, string]> = {
  'image.urlRefused': ['image.blocked', 'This image is blocked.'],
  'image.loadFailed': ['image.loadFailed', 'The image could not be loaded.'],
};
</script>
