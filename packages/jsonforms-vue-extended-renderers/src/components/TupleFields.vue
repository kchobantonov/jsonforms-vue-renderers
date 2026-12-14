<template>
  <TuplePositionLayout
    v-if="layout"
    :schema="schema"
    :layout="layout"
    :binding="binding"
    :registry="registry"
  />
  <div v-else class="jsonforms-tuple-positions" :class="{ 'jsonforms-tuple-vertical': vertical }">
    <TuplePosition
      v-for="(position, index) in binding.prefix"
      :key="index"
      v-bind="binding"
      :schema="position"
      :index="index"
    />
  </div>
</template>

<script setup lang="ts">
import type { JsonFormsRendererRegistryEntry, JsonSchema, Layout } from '@jsonforms/core';
import type { TuplePositionBinding } from '../util/tupleLayout';
import TuplePosition from './TuplePosition.vue';
import TuplePositionLayout from './TuplePositionLayout.vue';

defineProps<{
  schema: JsonSchema;
  layout?: Layout;
  binding: TuplePositionBinding;
  registry: JsonFormsRendererRegistryEntry[];
  vertical: boolean;
}>();
</script>

<style scoped>
.jsonforms-tuple-positions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.jsonforms-tuple-positions > * {
  flex: 1 1 12rem;
  min-inline-size: 0;
}
.jsonforms-tuple-vertical {
  display: block;
}
</style>
