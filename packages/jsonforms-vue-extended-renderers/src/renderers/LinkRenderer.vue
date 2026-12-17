<template>
  <component
    v-if="layout.visible"
    :is="element"
    :data-link-inert="href ? undefined : ''"
    v-bind="attributes"
    >{{ label }}</component
  >
</template>

<script setup lang="ts">
import { deriveLabelForUISchemaElement, type Layout } from '@jsonforms/core';
import {
  rendererProps,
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
import { linkRelations } from '../util/linkRelations';

const props = defineProps(rendererProps<Layout>());
const { layout } = useJsonFormsLayout(props as RendererProps<Layout>);
const t = useTranslator();
const link = computed(
  () =>
    layout.value.uischema as Layout & {
      label?: string;
      href?: string;
      target?: string;
      rel?: unknown;
      i18n?: string;
    },
);
const label = computed(
  () =>
    deriveLabelForUISchemaElement(link.value, t.value) ?? link.value.label ?? link.value.href ?? '',
);
const href = computed(() =>
  presentationUrl(link.value.href, layout.value.config?.jsonformsExtended?.security?.urlPolicy),
);
const element = computed(() => (href.value ? 'a' : 'span'));
const attributes = computed(() => {
  if (!href.value) return {};
  const { target, rel } = link.value;
  const normalized = typeof target === 'string' ? target.toLowerCase() : '';
  const safeTarget = ['_self', '_blank', '_parent', '_top'].includes(normalized)
    ? normalized
    : undefined;
  return { href: href.value, target: safeTarget, rel: linkRelations(rel, safeTarget === '_blank') };
});

const urlDiagnostic = computed(() => {
  if (link.value.href && !href.value)
    return presentationWarning('link.urlPolicy', 'The link was blocked by the URL policy.');
});
const relationDiagnostic = computed(() => {
  const { rel } = link.value;
  if (rel !== undefined && typeof rel !== 'string')
    return presentationWarning('link.relType', 'Link rel must be a string.');
});
watchUIDiagnostics(() =>
  layout.value.visible
    ? [urlDiagnostic.value, relationDiagnostic.value].filter((warning) => warning !== undefined)
    : [],
);
</script>
