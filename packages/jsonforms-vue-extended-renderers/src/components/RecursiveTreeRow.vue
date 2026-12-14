<template>
  <li :style="{ '--node-depth': node.depth }" data-recursive-node>
    <button
      type="button"
      class="jsonforms-recursive-node"
      :aria-current="selected ? 'true' : undefined"
      @click="emit('select', node.path)"
    >
      {{ node.label }}
    </button>
    <ContainerValidationIndicator :element="element" :path="node.path" kind="item" />
    <button v-if="rename" type="button" @click="emit('rename', node)">
      {{ translate('mixed.rename', 'Rename') }}
    </button>
    <button v-if="remove" type="button" @click="emit('remove', node)">
      {{ translate('mixed.delete', 'Delete') }}
    </button>
  </li>
</template>

<script setup lang="ts">
import type { UISchemaElement } from '@jsonforms/core';
import { useTranslator } from '@jsonforms/vue';
import type { RecursiveNode } from '@chobantonov/jsonforms-vue-renderer-common';
import ContainerValidationIndicator from './ContainerValidationIndicator.vue';

defineProps<{
  node: RecursiveNode;
  element: UISchemaElement;
  selected: boolean;
  rename: boolean;
  remove: boolean;
}>();
const emit = defineEmits<{
  select: [path: string];
  rename: [node: RecursiveNode];
  remove: [node: RecursiveNode];
}>();
const translate = useTranslator();
</script>

<style scoped>
li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  padding-inline-start: min(calc(var(--node-depth) * 0.75rem), 30%);
}
button {
  font: inherit;
  color: inherit;
  border: 1px solid transparent;
  background: transparent;
  border-radius: 0.25rem;
  padding: 0.25rem 0.4rem;
  cursor: pointer;
}
.jsonforms-recursive-node {
  overflow-wrap: anywhere;
  text-align: start;
}
[aria-current='true'] {
  background: color-mix(in srgb, currentColor 10%, transparent);
  border-color: currentColor;
}
</style>
