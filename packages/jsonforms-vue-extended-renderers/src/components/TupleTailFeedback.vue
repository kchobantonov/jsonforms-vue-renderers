<template>
  <p
    v-if="forbiddenMessage"
    role="alert"
    class="jsonforms-container-own-errors"
    data-additional-items-errors
  >
    {{ forbiddenMessage }}
  </p>
  <div v-if="notice" class="jsonforms-collection-descendant-notice" data-additional-items-summary>
    <span>{{ notice }}</span>
    <component
      :is="buttons?.component ?? 'button'"
      v-bind="buttons?.reveal ?? { type: 'button' }"
      @click="revealFirst"
    >
      {{ t('collection.firstError', 'Go to first error') }}
    </component>
  </div>
</template>

<script setup lang="ts">
import { defaultErrorTranslator, getCombinedErrorMessage } from '@jsonforms/core';
import {
  directValidationErrors,
  trailingItemValidation,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { useJsonForms, useTranslator, type useJsonFormsControl } from '@jsonforms/vue';
import { computed, inject } from 'vue';
import { TupleActionSurface } from '../util/tupleDialog';
import { collectionErrorCount } from './collectionFeedback';

const props = defineProps<{
  control: ReturnType<typeof useJsonFormsControl>['control']['value'];
  keys: string[];
  forbidden: boolean;
  reveal: (name: () => string | undefined) => void | Promise<void>;
}>();
const buttons = inject(TupleActionSurface, undefined);
const form = useJsonForms();
const t = useTranslator();
const tail = computed(() => {
  const { uischema, path, config } = props.control;
  return trailingItemValidation(form.core, uischema, path, props.keys, config);
});
const notice = computed(() => {
  if (!tail.value) return;
  const { count } = tail.value;
  return count === undefined
    ? t.value('validation.childrenErrors', 'Some items contain errors.')
    : collectionErrorCount(t.value, count);
});
const forbiddenMessage = computed(() => {
  if (!props.forbidden) return;
  const { path, schema, uischema } = props.control;
  const errors = directValidationErrors(form.core, path).filter(
    ({ keyword }) => keyword === 'additionalItems' || keyword === 'items',
  );
  return getCombinedErrorMessage(
    errors,
    form.i18n?.translateError ?? defaultErrorTranslator,
    t.value,
    schema,
    uischema,
    path,
  );
});
function revealFirst() {
  return props.reveal(() => tail.value?.first);
}
</script>

<style src="./containerValidation.css"></style>
<style src="./arrayPanel.css"></style>
