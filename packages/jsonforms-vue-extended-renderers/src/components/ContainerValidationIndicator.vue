<template>
  <span
    v-if="indicator"
    class="jsonforms-container-validation-indicator"
    data-container-validation
    :data-validation-kind="kind ?? 'section'"
    role="img"
    :aria-label="label"
    :title="label"
    >{{ indicator.count ?? '!' }}</span
  >
</template>

<script setup lang="ts">
import type { UISchemaElement } from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import { computed } from 'vue';
import { containerValidation } from '@chobantonov/jsonforms-vue-renderer-common';
import { sectionValidationText } from './sectionValidationText';

const props = defineProps<{
  element: UISchemaElement;
  path: string | string[];
  kind?: 'section' | 'collection' | 'item';
}>();
const form = useJsonForms();
const t = useTranslator();
const indicator = computed(() =>
  containerValidation(form.core, props.element, props.path, form.config, props.kind),
);
const label = computed(() => sectionValidationText(t.value, indicator.value?.count));
</script>
<style src="./containerValidation.css"></style>
