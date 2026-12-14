<template>
  <DispatchRenderer
    :schema="schema"
    :uischema="layout"
    :path="binding.parentPath"
    :enabled="binding.enabled"
    :readonly="binding.readonly"
    :renderers="renderers"
    :cells="form.cells"
  />
  <ul
    v-if="omittedErrors.length"
    :aria-label="t('tuple.omittedErrors', 'Errors in omitted tuple positions')"
  >
    <li v-for="{ index, message } in omittedErrors" :key="index" role="alert">
      {{ message }}
    </li>
  </ul>
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';
import {
  composePaths,
  createControlElement,
  defaultErrorTranslator,
  errorAt,
  getCombinedErrorMessage,
  getI18nKey,
  isControl,
  subErrorsAt,
  type JsonFormsRendererRegistryEntry,
  type JsonSchema,
  type Layout,
} from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import { computed, provide } from 'vue';
import TupleLayoutPosition from './TupleLayoutPosition.vue';
import {
  TupleLayoutBinding,
  tuplePlacedPositions,
  type TuplePositionBinding,
} from '../util/tupleLayout';
import {
  resolveTupleValue,
  tupleEditorSchema,
  tuplePositionLabel,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<{
  schema: JsonSchema;
  layout: Layout;
  binding: TuplePositionBinding;
  registry: JsonFormsRendererRegistryEntry[];
}>();
const form = useJsonForms();
const t = useTranslator();
provide(
  TupleLayoutBinding,
  computed(() => props.binding),
);

// The override is local to the authored layout. A delegated value receives
// the ordinary family registry in TuplePosition.
const positionRenderer: JsonFormsRendererRegistryEntry = {
  tester: (element) => (isControl(element) ? Number.MAX_SAFE_INTEGER : -1),
  renderer: TupleLayoutPosition,
};
const renderers = computed(() => [positionRenderer, ...props.registry]);
const placed = computed(() => tuplePlacedPositions(props.layout, props.binding.prefix.length));
const omittedErrors = computed(() => {
  const core = form.core;
  if (!core) return [];
  return props.binding.prefix.flatMap((position, index) => {
    if (placed.value.has(index)) return [];
    const schema = tupleEditorSchema(
      resolveTupleValue(position, props.binding.rootSchema),
      tuplePositionLabel(index, t.value),
    );
    const ui = createControlElement('#');
    const path = composePaths(props.binding.parentPath, String(index));
    const errors = [...errorAt(path, schema)(core), ...subErrorsAt(path, schema)(core)];
    const error = getCombinedErrorMessage(
      errors,
      form.i18n?.translateError ?? defaultErrorTranslator,
      t.value,
      schema,
      ui,
      path,
    );
    if (!error) return [];
    const label = t.value(
      getI18nKey(schema, ui, path, 'label'),
      schema.title ?? tuplePositionLabel(index, t.value),
    );
    const message = t
      .value('tuple.positionError', `${label}: ${error}`, { label, error })
      .replace('{label}', () => label)
      .replace('{error}', () => error);
    return [{ index, message }];
  });
});
</script>

<style scoped>
ul {
  color: var(--jsonforms-error-color, #b42318);
}
</style>
