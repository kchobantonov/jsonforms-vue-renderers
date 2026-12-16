<template>
  <span
    v-if="label.visible && needsEvaluator && !evaluator && !loadFailed"
    role="status"
    aria-busy="true"
  >
    {{ form.i18n?.translate?.('composite.summary.loading', 'Loading…') ?? 'Loading…' }}
  </span>
  <MarkupText
    v-else-if="label.visible"
    :class="{ 'jsonforms-card-markup': presentationOnly }"
    :text="content.text"
    :substitutions="content.substitutions"
    :options="markupOptions"
    :config="label.config"
    :typography="typography"
    :typography-class="typographyClass"
    :interactive="!presentationOnly"
  />
</template>

<script setup lang="ts">
import type { LabelElement } from '@jsonforms/core';
import { rendererProps, useJsonForms, useJsonFormsLabel, type RendererProps } from '@jsonforms/vue';
import { computed, inject, toValue, type Component, type PropType } from 'vue';
import MarkupText from '../components/MarkupText';
import {
  hasExpressions,
  splitTemplate,
  resolveLabelContent,
  useLabelEvaluator,
  LabelInterpolationContextKey,
  nearestArrayItem,
  presentationWarning,
  watchUIDiagnostics,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps({
  ...rendererProps<LabelElement>(),
  typography: [Object, Function] as PropType<Component>,
  typographyClass: String,
  presentationOnly: Boolean,
});
const { label } = useJsonFormsLabel(props as RendererProps<LabelElement>);
const form = useJsonForms();
const hostContext = inject(LabelInterpolationContextKey, undefined);
const options = computed(() => props.uischema.options);
const markupOptions = computed(() =>
  props.presentationOnly ? { ...options.value, typography: false } : options.value,
);
const needsEvaluator = computed(
  () =>
    label.value.visible &&
    options.value?.interpolate === true &&
    hasExpressions(splitTemplate(label.value.text ?? '')),
);
const { evaluator, loadFailed } = useLabelEvaluator(needsEvaluator);
const content = computed(() => {
  const result = resolveLabelContent({
    text: label.value.text ?? '',
    options: options.value,
    form,
    config: label.value.config,
    evaluator: evaluator.value,
    item: () => nearestArrayItem(form.core?.data, props.path ?? ''),
    context: () => toValue(hostContext),
    trackParameters: true,
  });
  return loadFailed.value && needsEvaluator.value
    ? { ...result, failures: ['The Label expression evaluator could not load.'] }
    : result;
});
watchUIDiagnostics(() =>
  label.value.visible && content.value.failures.length
    ? [presentationWarning('label.interpolation', content.value.failures.join('\n'))]
    : [],
);
</script>
