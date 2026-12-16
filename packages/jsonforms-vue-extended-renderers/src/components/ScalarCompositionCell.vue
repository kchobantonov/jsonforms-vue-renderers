<template>
  <DispatchCell
    v-if="cell.visible"
    :schema="presentation"
    :uischema="cell.uischema"
    :path="cell.path"
    :id="cell.id"
    :enabled="cell.enabled"
    :readonly="readonly"
    :renderers="cell.renderers"
    :cells="cell.cells"
  />
</template>

<script setup lang="ts">
import { isInherentlyReadonly, type ControlElement } from '@jsonforms/core';
import { DispatchCell, rendererProps, useJsonForms, useJsonFormsCell } from '@jsonforms/vue';
import { computed } from 'vue';
import { scalarCompositionFallback, scalarCompositionSchema } from '../util/scalarComposition';
import { provideScalarCompositionFeedback } from '../util/scalarCompositionFeedback';

const props = defineProps(rendererProps<ControlElement>());
const { cell } = useJsonFormsCell(props);
const form = useJsonForms();
const projected = computed(() =>
  scalarCompositionSchema(
    cell.value.schema,
    cell.value.rootSchema,
    form.core?.ajv?.opts.ignoreKeywordsWithRef,
  ),
);
const presentation = computed(
  () => projected.value ?? scalarCompositionFallback(cell.value.schema),
);
const readonly = computed(
  () =>
    cell.value.readonly ||
    isInherentlyReadonly(
      { jsonforms: form },
      props,
      cell.value.uischema,
      projected.value,
      form.core?.data,
      cell.value.config,
    ),
);
provideScalarCompositionFeedback(cell, projected);
</script>
