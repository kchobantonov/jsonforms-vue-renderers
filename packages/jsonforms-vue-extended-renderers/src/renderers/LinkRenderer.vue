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
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps(rendererProps<Layout>());
const { layout } = useJsonFormsLayout(props as RendererProps<Layout>);
const t = useTranslator();
const link = computed(
  () =>
    layout.value.uischema as Layout & {
      label?: string;
      href?: string;
      target?: string;
      rel?: string;
      i18n?: string;
    },
);
const label = computed(() => {
  const { i18n, label, href } = link.value;
  const fallback = label ?? href ?? '';
  return i18n ? (t.value(`${i18n}.label`, fallback) ?? fallback) : fallback;
});
const href = computed(() =>
  presentationUrl(link.value.href, layout.value.config?.jsonformsExtended?.security?.urlPolicy),
);
const element = computed(() => (href.value ? 'a' : 'span'));
const attributes = computed(() => {
  if (!href.value) return {};
  const { target, rel } = link.value;
  const safeTarget = ['_self', '_blank', '_parent', '_top'].includes(target ?? '')
    ? target
    : undefined;
  const tokens = new Set(
    (rel ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .map((token) => token.toLowerCase()),
  );
  if (safeTarget === '_blank') {
    tokens.delete('opener');
    tokens.add('noopener');
    tokens.add('noreferrer');
  }
  return { href: href.value, target: safeTarget, rel: [...tokens].join(' ') || undefined };
});
watchUIDiagnostics(() =>
  layout.value.visible && link.value.href && !href.value
    ? [presentationWarning('link.urlPolicy', 'The link was blocked by the URL policy.')]
    : [],
);
</script>
