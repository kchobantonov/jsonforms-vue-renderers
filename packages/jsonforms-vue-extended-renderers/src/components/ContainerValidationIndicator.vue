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
const label = computed(() => {
  const count = indicator.value?.count;
  if (count === undefined)
    return t.value('validation.containerHasErrors', 'This section contains errors');
  const key = count === 1 ? 'validation.containerError' : 'validation.containerErrors';
  const fallback = count === 1 ? '1 error in this section' : `${count} errors in this section`;
  return t.value(key, fallback, { count });
});
</script>
<style src="./containerValidation.css"></style>
