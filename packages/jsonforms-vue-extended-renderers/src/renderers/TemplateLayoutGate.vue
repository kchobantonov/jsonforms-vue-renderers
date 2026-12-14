<template>
  <template v-if="layout.visible">
    <p v-if="issue" role="alert" :data-template-diagnostic="issue">{{ message }}</p>
    <slot v-else />
  </template>
</template>

<script setup lang="ts">
import type { LayoutProps } from '@jsonforms/core';
import { useTranslator } from '@jsonforms/vue';
import { computed } from 'vue';
import {
  resolveTemplateLanguage,
  templateEngineIssue,
  templateLanguageLabel,
  type TemplateLanguage,
} from '../core/templateLanguage';
import type { TemplateLayout } from '../core/types';
import {
  presentationWarning,
  watchUIDiagnostics,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<{ layout: LayoutProps; engine?: TemplateLanguage }>();
const t = useTranslator();
const language = computed(() =>
  resolveTemplateLanguage(props.layout.uischema as TemplateLayout, props.layout.config),
);
const issue = computed(() =>
  props.engine === language.value
    ? templateEngineIssue(language.value, props.layout.config)
    : 'template.unsupportedLanguage',
);
const message = computed(() => {
  const label = templateLanguageLabel(language.value);
  if (issue.value === 'template.evaluationDisabled') {
    return t
      .value(
        issue.value,
        'Enable jsonformsExtended.security.allowScriptEvaluation to render trusted {language} templates.',
        { language: label },
      )
      .replace('{language}', () => label);
  }
  return t
    .value('template.unsupportedLanguage', 'The template language {language} is unsupported.', {
      language: label,
    })
    .replace('{language}', () => label);
});
watchUIDiagnostics(
  () =>
    props.layout.visible && issue.value ? [presentationWarning(issue.value, message.value)] : [],
  ({ code }) => JSON.stringify([code, templateLanguageLabel(language.value)]),
);
</script>
