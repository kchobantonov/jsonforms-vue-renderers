<template>
  <ErrorSummaryDisclosure
    v-if="errors.length"
    :count="errors.length"
    :title="title"
    :resolve-entries="resolveEntries"
    :button="button"
    :button-props="buttonProps"
  />
</template>

<script setup lang="ts">
import {
  containerValidation,
  formatSectionSummary,
  sectionSummaryErrors,
} from '@chobantonov/jsonforms-vue-renderer-common';
import {
  defaultErrorTranslator,
  type ControlElement,
  type JsonSchema,
  type LayoutProps,
  type UISchemaElement,
} from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import { computed, type Component } from 'vue';
import ErrorSummaryDisclosure from './ErrorSummaryDisclosure.vue';
import { findSummaryItemDetail } from '../util/arrayItemDetail';

const props = defineProps<{
  layout: Pick<LayoutProps, 'schema' | 'path' | 'uischema'>;
  segments?: string[];
  element?: UISchemaElement;
  indicatorElement?: UISchemaElement;
  item?: boolean;
  itemIndex?: number;
  nodeAt?: (
    path: string,
    segments: string[],
  ) => { schema: JsonSchema; element: UISchemaElement } | undefined;
  fallbackPath?: string;
  button: Component;
  buttonProps?: Record<string, unknown>;
}>();
const form = useJsonForms();
const t = useTranslator();
const element = computed(() => props.element ?? props.layout.uischema);
const policy = computed(() => props.indicatorElement ?? element.value);
const scope = computed(
  () => props.segments ?? (props.layout.path ? props.layout.path.split('.') : []),
);
const kind = computed(() => (props.item || props.itemIndex !== undefined ? 'item' : 'section'));
const errors = computed(() =>
  containerValidation(form.core, policy.value, scope.value, form.config, kind.value)
    ? sectionSummaryErrors(form.core, element.value, scope.value, kind.value)
    : [],
);
const title = computed(() => {
  const count = errors.value.length;
  return count === 1
    ? t.value('validation.containerError', '1 error in this section', { count })
    : t.value('validation.containerErrors', `${count} errors in this section`, { count });
});

const rootSchema = computed(() => form.core?.schema ?? props.layout.schema);
function detailForItem(ui: ControlElement, schema: JsonSchema, path: string[]) {
  return findSummaryItemDetail(ui, schema, rootSchema.value, form.uischemas ?? [], path);
}

const resolveEntries = (limit: number) =>
  formatSectionSummary(errors.value.slice(0, limit), {
    schema: props.layout.schema,
    rootSchema: rootSchema.value,
    element: element.value,
    scope: scope.value,
    itemIndex: props.itemIndex,
    nodeAt: props.nodeAt,
    fallbackPath: props.fallbackPath,
    detailForItem,
    translate: t.value,
    translateError: form.i18n?.translateError ?? defaultErrorTranslator,
  });
</script>
