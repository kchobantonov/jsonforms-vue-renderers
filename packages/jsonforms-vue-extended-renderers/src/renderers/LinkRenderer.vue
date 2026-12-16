<template>
  <component v-if="layout.visible" :is="element" v-bind="attributes">{{ label }}</component>
</template>

<script setup lang="ts">
import type { Layout } from '@jsonforms/core';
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
  type UIDiagnostic,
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
const label = computed(() => {
  const { i18n, label, href } = link.value;
  const fallback = label ?? href ?? '';
  return i18n
    ? (t.value(`${i18n}.label`, fallback, { uischema: link.value }) ?? fallback)
    : fallback;
});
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

watchUIDiagnostics(() => {
  if (!layout.value.visible) return [];
  const diagnostics: UIDiagnostic[] = [];
  const { href: source, rel } = link.value;
  if (source && !href.value)
    diagnostics.push(
      presentationWarning('link.urlPolicy', 'The link was blocked by the URL policy.'),
    );
  if (rel !== undefined && typeof rel !== 'string')
    diagnostics.push(presentationWarning('link.relType', 'Link rel must be a string.'));
  return diagnostics;
});
</script>
