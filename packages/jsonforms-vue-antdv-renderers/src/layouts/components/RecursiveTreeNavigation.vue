<template>
  <Tree
    :tree-data="items"
    :motion="motion"
    :expanded-keys="expanded"
    :selected-keys="[selectedKey]"
    :active-key="focusedKey"
    :virtual="false"
    block-node
    show-line
    @expand="updateExpanded"
    @select="select"
    @focus="focusedKey = selectedKey"
    @blur="focusedKey = undefined"
    @active-change="setFocusedKey"
  >
    <template #title="item">
      <span
        role="treeitem"
        :aria-label="item.title"
        :aria-level="item.node.depth + 1"
        :aria-selected="item.key === selectedKey"
        :aria-expanded="item.children?.length ? expanded.includes(item.key) : undefined"
        ><slot :item="item"
      /></span>
    </template>
  </Tree>
</template>

<script setup lang="ts">
import type { RecursiveTreeViewProps } from '@chobantonov/jsonforms-vue-extended-renderers';
import { Tree } from 'ant-design-vue';
import { ref } from 'vue';

defineProps<RecursiveTreeViewProps>();
const expanded = defineModel<string[]>('expanded', { required: true });
const emit = defineEmits<{ select: [key: string] }>();
const motion = { css: false };
const focusedKey = ref<string>();

function setFocusedKey(key: string | number | null) {
  focusedKey.value = key == null ? undefined : String(key);
}

function updateExpanded(keys: Array<string | number>) {
  expanded.value = keys.map(String);
}

function select([key]: Array<string | number>) {
  if (key != null) emit('select', String(key));
}
</script>

<style scoped>
:deep(.ant-tree-node-content-wrapper) {
  min-inline-size: 0;
  white-space: normal;
}
</style>
