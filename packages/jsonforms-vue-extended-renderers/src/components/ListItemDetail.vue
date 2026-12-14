<template>
  <div>
    <DispatchRenderer
      v-if="index !== undefined"
      :schema="schema"
      :uischema="layout"
      :path="composePaths(control.path, String(index))"
      :enabled="control.enabled"
      :readonly="control.readonly"
      :renderers="control.renderers"
      :cells="control.cells"
    />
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
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';

defineProps<{
  control: StatePropsOfArrayControl & { translations: ArrayTranslations };
  schema: JsonSchema;
  layout: UISchemaElement;
  index?: number;
}>();
</script>
