<template>
  <ErrorSummaryDisclosure
    :count="summaryErrors.length"
    :title="title"
    :resolve-entries="resolveEntries"
    :button="button"
    :button-props="buttonProps"
  />
</template>

<script setup lang="ts">
import { defaultErrorTranslator, type ControlElement, type JsonSchema } from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import { computed, type Component } from 'vue';
import {
  collectionSummaryErrors,
  formatCollectionSummary,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { findSummaryItemDetail } from '../util/arrayItemDetail';
import ErrorSummaryDisclosure from './ErrorSummaryDisclosure.vue';
import { collectionErrorCount, type CollectionFeedbackControl } from './collectionFeedback';

const props = defineProps<{
  control: CollectionFeedbackControl;
  button: Component;
  buttonProps?: Record<string, unknown>;
}>();
const form = useJsonForms();
const t = useTranslator();
const scope = computed(() => (props.control.path ? props.control.path.split('.') : []));
const summaryErrors = computed(() => collectionSummaryErrors(form.core, scope.value));
function detailForItem(ui: ControlElement, schema: JsonSchema, path: string[]) {
  const { rootSchema, uischemas } = props.control;
  if (rootSchema) return findSummaryItemDetail(ui, schema, rootSchema, uischemas ?? [], path);
}

function itemLayout(path: string[]) {
  const { schema, uischema } = props.control;
  if (schema) return detailForItem(uischema as ControlElement, schema, path);
}
const resolveEntries = (limit: number) =>
  formatCollectionSummary(summaryErrors.value.slice(0, limit), {
    scope: scope.value,
    itemSchema: props.control.schema,
    rootSchema: props.control.rootSchema ?? {},
    itemLayout,
    detailForItem,
    translate: t.value,
    translateError: form.i18n?.translateError ?? defaultErrorTranslator,
  });
const title = computed(() => collectionErrorCount(t.value, summaryErrors.value.length));
</script>
