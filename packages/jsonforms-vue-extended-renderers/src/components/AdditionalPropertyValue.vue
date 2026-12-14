<template>
  <IsolatedValueEditor
    v-if="item.literal"
    :schema="item.schema"
    :root-schema="rootSchema"
    :value="item.value"
    :uischema="item.uischema"
    :readonly="item.readonly"
    :update="update"
  />
  <DispatchRenderer
    v-else
    :schema="item.schema"
    :uischema="item.uischema"
    :path="item.path"
    :enabled="enabled"
    :readonly="item.readonly"
    :renderers="form.renderers"
    :cells="form.cells"
  />
</template>

<script setup lang="ts">
import { ExtendedDispatchRenderer as DispatchRenderer } from './ExtendedDispatchRenderer';
import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import { provide } from 'vue';
import { MixedTreeNavigationContextSymbol } from '@chobantonov/jsonforms-vue-renderer-common';
import IsolatedValueEditor from './IsolatedValueEditor.vue';

const props = defineProps<{
  item: {
    name: string;
    value: unknown;
    schema: JsonSchema;
    uischema: UISchemaElement;
    path: string;
    readonly: boolean;
    literal: boolean;
  };
  rootSchema: JsonSchema;
  enabled: boolean;
  updateLiteralValue: (key: string, previous: unknown, value: unknown) => boolean;
}>();
const form = useJsonForms();
if (props.item.literal) {
  // A local path in the nested form cannot navigate an outer tree.
  provide(MixedTreeNavigationContextSymbol, { active: () => false, selectPath: () => {} });
}
const update = (previous: unknown, value: unknown) =>
  props.updateLiteralValue(props.item.name, previous, value);
</script>
