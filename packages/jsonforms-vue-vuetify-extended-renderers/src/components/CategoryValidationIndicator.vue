<template>
  <ContainerValidationIndicator :element="element" :path="path">
    <template #default="{ attributes, text }">
      <VTooltip
        v-model="open"
        :target="marker ?? undefined"
        location="bottom start"
        :max-width="360"
        :max-height="280"
        content-class="overflow-y-auto"
        interactive
        open-on-click
        :close-delay="150"
      >
        <template #activator="{ props: activator }">
          <span v-bind="{ ...attributes, ...activator }" ref="marker" class="position-relative">{{
            text
          }}</span>
        </template>
        <template v-if="open">
          <strong>{{ title }}</strong>
          <ul class="ps-4">
            <li v-for="({ path: label, message }, index) in entries" :key="index">
              <strong v-if="label">{{ label }}: </strong>{{ message }}
            </li>
          </ul>
        </template>
      </VTooltip>
    </template>
  </ContainerValidationIndicator>
</template>

<script setup lang="ts">
import {
  ContainerValidationIndicator,
  findSummaryItemDetail,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  formatSectionSummary,
  sectionSummaryErrors,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { defaultErrorTranslator, type JsonSchema, type UISchemaElement } from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import { computed, ref, useTemplateRef, watch } from 'vue';
import { VTooltip } from 'vuetify/components';

const props = defineProps<{ element: UISchemaElement; path: string; schema: JsonSchema }>();
const form = useJsonForms();
const translate = useTranslator();
const open = ref(false);
const marker = useTemplateRef<HTMLElement>('marker');
const scope = computed(() => (props.path ? props.path.split('.') : []));
const rootSchema = computed(() => form.core?.schema ?? props.schema);
const errors = computed(() => sectionSummaryErrors(form.core, props.element, scope.value));
const title = computed(() => {
  const count = errors.value.length;
  return count === 1
    ? translate.value('validation.containerError', '1 error in this section', { count })
    : translate.value('validation.containerErrors', `${count} errors in this section`, { count });
});
const entries = computed(() =>
  formatSectionSummary(errors.value, {
    schema: props.schema,
    rootSchema: rootSchema.value,
    element: props.element,
    scope: scope.value,
    detailForItem: (control, schema, path) =>
      findSummaryItemDetail(control, schema, rootSchema.value, form.uischemas ?? [], path),
    translate: translate.value,
    translateError: form.i18n?.translateError ?? defaultErrorTranslator,
  }),
);

watch(marker, (element, _, onCleanup) => {
  const header = element?.closest('button, [role="tab"]');
  if (!header) return;
  // Let keyboard users read the tooltip from the native header's focus stop.
  const focus = () => {
    if (header.matches(':focus-visible')) open.value = true;
  };
  const blur = () => (open.value = false);
  header.addEventListener('focus', focus);
  header.addEventListener('blur', blur);
  onCleanup(() => {
    header.removeEventListener('focus', focus);
    header.removeEventListener('blur', blur);
    open.value = false;
  });
});
</script>
