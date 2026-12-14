<template>
  <IsolatedValueEditor
    :value="node.data"
    :schema="node.control.schema"
    :root-schema="rootSchema"
    :uischema="uischema"
    :readonly="node.control.readonly || !node.control.enabled"
    :retain-value="node.isDynamicProperty || node.isArrayItem"
    :update="update"
  />
</template>

<script setup lang="ts">
import type { ControlElement, JsonSchema } from '@jsonforms/core';
import { computed, provide } from 'vue';
import {
  MixedTreeNavigationContextSymbol,
  type MixedTreeNode,
} from '@chobantonov/jsonforms-vue-renderer-common';
import IsolatedValueEditor from './IsolatedValueEditor.vue';

const props = defineProps<{
  node: MixedTreeNode;
  rootSchema: JsonSchema;
  updateNode: (nodeId: string, previous: unknown, value: unknown) => boolean;
}>();
const emit = defineEmits<{ navigate: [segments: string[]] }>();
const label = computed(() => props.node.label);
const isArrayItem = computed(() => props.node.isArrayItem);
const uischema = computed<ControlElement>(() => ({
  type: 'Control',
  scope: '#',
  label: label.value,
  options: isArrayItem.value ? { clearable: false } : undefined,
}));

provide(MixedTreeNavigationContextSymbol, {
  selectedDetailPath: () => '',
  selectPath: (path) =>
    emit('navigate', [...props.node.segments, ...(path ? path.split('.') : [])]),
});

const update = (previous: unknown, value: unknown) =>
  props.updateNode(props.node.nodeId, previous, value);
</script>
