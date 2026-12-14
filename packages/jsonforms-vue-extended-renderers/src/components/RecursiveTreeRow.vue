<template>
  <li :style="{ '--node-depth': node.depth }" :class="{ native: !widgets }" data-recursive-node>
    <component
      :is="widgets?.button ?? 'button'"
      v-bind="widgets?.buttonProps.action ?? { type: 'button' }"
      class="jsonforms-recursive-node"
      :aria-current="selected ? 'true' : undefined"
      @click="emit('select', node.path)"
    >
      {{ node.label }}
    </component>
    <ContainerValidationIndicator :element="element" :path="node.path" kind="item" />
    <component
      v-if="rename"
      :is="widgets?.button ?? 'button'"
      v-bind="widgets?.buttonProps.action ?? { type: 'button' }"
      @click="emit('rename', node)"
    >
      {{ translate('mixed.rename', 'Rename') }}
    </component>
    <component
      v-if="remove"
      :is="widgets?.button ?? 'button'"
      v-bind="widgets?.buttonProps.danger ?? { type: 'button' }"
      @click="emit('remove', node)"
    >
      {{ translate('mixed.delete', 'Delete') }}
    </component>
  </li>
</template>

<script setup lang="ts">
import type { UISchemaElement } from '@jsonforms/core';
import { useTranslator } from '@jsonforms/vue';
import type { RecursiveNode } from '@chobantonov/jsonforms-vue-renderer-common';
import { inject } from 'vue';
import ContainerValidationIndicator from './ContainerValidationIndicator.vue';
import { recursiveTreeWidgets } from '../util/recursiveTreeWidgets';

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
const widgets = inject(recursiveTreeWidgets, undefined);
</script>

<style scoped>
li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  padding-inline-start: min(calc(var(--node-depth) * 0.75rem), 30%);
}
.native button {
  font: inherit;
  color: inherit;
  border: 1px solid transparent;
  background: transparent;
  padding: 0.25rem 0.4rem;
  cursor: pointer;
}
.jsonforms-recursive-node {
  min-inline-size: 0;
  max-inline-size: 100%;
  height: auto;
  white-space: normal;
  overflow-wrap: anywhere;
  text-align: start;
}
.jsonforms-recursive-node :deep(.v-btn__content) {
  white-space: normal;
}
[aria-current='true'] {
  background: color-mix(in srgb, currentColor 10%, transparent);
  border-color: currentColor;
}
</style>
