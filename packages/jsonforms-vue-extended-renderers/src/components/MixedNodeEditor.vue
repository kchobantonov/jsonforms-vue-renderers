<template>
  <IsolatedValueEditor
    :value="node.data"
    :schema="node.control.schema"
    :segments="segments"
    :root-schema="rootSchema"
    :uischema="props.uischema ?? fallbackUiSchema"
    :readonly="node.control.readonly || !node.control.enabled"
    :retain-value="node.isDynamicProperty || node.isArrayItem"
    :update="update"
  />
</template>

<script setup lang="ts">
import type { ControlElement, JsonSchema, UISchemaElement } from '@jsonforms/core';
import { computed, provide } from 'vue';
import {
  MixedTreeNavigationContextSymbol,
  type MixedTreeNode,
} from '@chobantonov/jsonforms-vue-renderer-common';
import IsolatedValueEditor from './IsolatedValueEditor.vue';

const props = defineProps<{
  node: MixedTreeNode;
  rootSchema: JsonSchema;
  registryPath: string;
  uischema?: UISchemaElement;
  updateNode: (nodeId: string, previous: unknown, value: unknown) => boolean;
}>();
const emit = defineEmits<{ navigate: [segments: string[]] }>();
const label = computed(() => props.node.label);
const isArrayItem = computed(() => props.node.isArrayItem);
const segments = computed(() => [
  ...(props.node.control.path ? props.node.control.path.split('.') : []),
  ...props.node.segments,
]);
const fallbackUiSchema = computed<ControlElement>(() => ({
  type: 'Control',
  scope: '#',
  label: label.value,
  options: isArrayItem.value ? { clearable: false } : undefined,
}));

provide(MixedTreeNavigationContextSymbol, {
  selectedDetailPath: () => '',
  // Isolating the schema can rewrite its references and remove its resource ID.
  selectedDetailRegistryTarget: () => ({
    schema: props.node.control.schema,
    path: props.registryPath,
  }),
  selectPath: (path) =>
    emit('navigate', [...props.node.segments, ...(path ? path.split('.') : [])]),
});

const update = (previous: unknown, value: unknown) =>
  props.updateNode(props.node.nodeId, previous, value);
</script>
