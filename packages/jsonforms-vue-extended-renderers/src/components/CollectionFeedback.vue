<template>
  <div v-if="control.errors || indicator" class="jsonforms-collection-feedback">
    <p v-if="control.errors" class="jsonforms-container-own-errors">{{ control.errors }}</p>
    <div v-if="indicator" class="jsonforms-collection-descendant-notice">
      <span data-container-validation data-validation-kind="collection">{{ notice }}</span>
      <slot
        v-if="first !== undefined && reveal"
        name="reveal"
        :label="revealLabel"
        :reveal="revealError"
      >
        <component :is="summaryButton" v-bind="summaryButtonProps" @click="revealError">
          {{ revealLabel }}
        </component>
      </slot>
    </div>
    <CollectionSummaryDisclosure
      v-if="indicator && summaryButton"
      :button="summaryButton"
      :button-props="summaryButtonProps"
      :control="control"
    />
  </div>
</template>

<script setup lang="ts">
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import { computed, type Component } from 'vue';
import {
  containerValidation,
  firstInvalidArrayIndex,
} from '@chobantonov/jsonforms-vue-renderer-common';
import CollectionSummaryDisclosure from './CollectionSummaryDisclosure.vue';
import { collectionErrorCount, type CollectionFeedbackControl } from './collectionFeedback';

const props = defineProps<{
  control: CollectionFeedbackControl;
  reveal?: (index: number) => unknown;
  summaryButton?: Component;
  summaryButtonProps?: Record<string, unknown>;
}>();
const form = useJsonForms();
const t = useTranslator();
const revealLabel = computed(() => t.value('collection.firstError', 'Go to first error'));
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
  return collectionErrorCount(t.value, count);
});
</script>

<style src="./arrayPanel.css"></style>
