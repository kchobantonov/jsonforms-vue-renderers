<template>
  <div
    class="jsonforms-table-label-summary"
    style="min-width: 0; overflow: hidden; user-select: text"
  >
    <DispatchRenderer
      :uischema="label"
      :schema="schema"
      :path="rowPath"
      :renderers="renderers"
      :enabled="false"
      :readonly="true"
    />
  </div>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';
import type { JsonFormsRendererRegistryEntry, JsonSchema, LabelElement } from '@jsonforms/core';
import { computed } from 'vue';
import { nearestArrayItemPath } from '@chobantonov/jsonforms-vue-renderer-common';
import { useJsonForms } from '@jsonforms/vue';

const props = defineProps<{
  label: LabelElement;
  schema: JsonSchema;
  path: string;
  renderers?: JsonFormsRendererRegistryEntry[];
}>();
const form = useJsonForms();
const rowPath = computed(() => nearestArrayItemPath(form.core?.data, props.path) ?? props.path);
</script>
