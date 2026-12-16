<template>
  <div>
    <template v-if="index !== undefined">
      <component :is="validationSummary" :key="path" :layout="summaryLayout" :item-index="index" />
      <DispatchRenderer
        :schema="schema"
        :uischema="layout"
        :path="path"
        :enabled="control.enabled"
        :readonly="control.readonly"
        :renderers="control.renderers"
        :cells="control.cells"
      />
    </template>
    <strong v-else>{{ control.translations.noSelection }}</strong>
  </div>
</template>

<script setup lang="ts">
import {
  composePaths,
  type ArrayTranslations,
  type JsonSchema,
  type StatePropsOfArrayControl,
  type UISchemaElement,
} from '@jsonforms/core';
import { computed, type Component } from 'vue';
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';

const props = defineProps<{
  control: StatePropsOfArrayControl & { translations: ArrayTranslations };
  schema: JsonSchema;
  layout: UISchemaElement;
  index?: number;
  validationSummary?: Component;
}>();
const path = computed(() => composePaths(props.control.path, String(props.index)));
const summaryLayout = computed(() => ({
  path: path.value,
  schema: props.schema,
  uischema: props.layout,
}));
</script>
