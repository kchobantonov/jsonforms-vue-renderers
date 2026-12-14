<template>
  <div v-if="control.errors || indicator" class="jsonforms-collection-feedback">
    <p v-if="control.errors" class="jsonforms-container-own-errors">{{ control.errors }}</p>
    <div v-if="indicator" class="jsonforms-collection-descendant-notice">
      <span data-container-validation data-validation-kind="collection">{{ notice }}</span>
      <slot
        v-if="first !== undefined && reveal"
        name="reveal"
        :label="t('collection.firstError', 'Go to first error')"
        :reveal="revealError"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { UISchemaElement } from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import { computed } from 'vue';
import {
  containerValidation,
  firstInvalidArrayIndex,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<{
  control: { errors?: string; path: string; uischema: UISchemaElement; data?: unknown };
  reveal?: (index: number) => unknown;
}>();
const form = useJsonForms();
const t = useTranslator();
const indicator = computed(() =>
  containerValidation(
    form.core,
    props.control.uischema,
    props.control.path,
    form.config,
    'collection',
  ),
);
const first = computed(() => {
  const { path, data } = props.control;
  if (indicator.value && props.reveal && Array.isArray(data)) {
    return firstInvalidArrayIndex(form.core, path, data.length);
  }
});
const revealError = () => {
  if (first.value !== undefined) props.reveal?.(first.value);
};
const notice = computed(() => {
  const count = indicator.value?.count;
  if (count === undefined)
    return t.value('validation.childrenErrors', 'Some items contain errors.');
  const fallback = count === 1 ? '1 error in items.' : `${count} errors in items.`;
  return t.value(
    count === 1 ? 'validation.childrenErrorCount' : 'validation.childrenErrorsCount',
    fallback,
    { count },
  );
});
</script>

<style src="./arrayPanel.css"></style>
