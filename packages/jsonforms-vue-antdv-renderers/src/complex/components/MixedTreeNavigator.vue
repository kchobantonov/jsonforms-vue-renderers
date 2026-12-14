<template>
  <MixedTreeViewport pane="tree" class="jsonforms-antdv-mixed-tree-pane">
    <Input
      v-model:value="treeSearch"
      allow-clear
      class="jsonforms-antdv-mixed-tree-search"
      :aria-label="searchLabel"
      :placeholder="searchLabel"
    />
    <Tree
      block-node
      show-line
      class="jsonforms-antdv-mixed-tree"
      :tree-data="treeData"
      :motion="treeMotion"
      :expanded-keys="expandedKeys"
      :selected-keys="[activeNodeId]"
      :active-key="keyboardActiveKey"
      @focus="setFocusedKey(activeNodeId)"
      @blur="setFocusedKey(null)"
      @active-change="setFocusedKey"
      @expand="expand"
      @select="select"
    >
      <template #title="{ node }">
        <MixedTreeTitle
          v-if="node"
          v-model:rename-value="renameValue"
          :node="node"
          :selected="activeNodeId === node.nodeId"
          :expanded="expandedKeys.includes(node.nodeId)"
          :primitive-toggle-label="primitiveToggleLabel"
          :show-primitives="showPrimitivesInTree"
          :renaming="renamingNodeId === node.nodeId"
          @toggle-primitives="toggleShowPrimitives"
          @start-rename="startRename(node)"
          @commit-rename="commitRename(node)"
          @cancel-rename="cancelRename"
          @delete="deleteNode(node)"
        />
      </template>
    </Tree>
    <div v-if="renameError" role="alert" class="rename-error">{{ renameError }}</div>
  </MixedTreeViewport>
</template>

<script setup lang="ts">
import { MixedTreeViewport } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  flattenMixedTree,
  type MixedTreeNode,
  type useMixedControl,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { useTranslator } from '@jsonforms/vue';
import { Input, Tree, theme } from 'ant-design-vue';
import { computed, ref } from 'vue';
import MixedTreeTitle from './MixedTreeTitle.vue';

interface TreeNode {
  key: string;
  title: string;
  node: MixedTreeNode;
  children?: TreeNode[];
}

const { mixed } = defineProps<{ mixed: ReturnType<typeof useMixedControl> }>();
const {
  activeNodeId,
  cancelRename,
  commitRename,
  deleteNode,
  openedNodeIds,
  primitiveToggleLabel,
  renameError,
  renameValue,
  renamingNodeId,
  selectSegments,
  showPrimitivesInTree,
  startRename,
  toggleShowPrimitives,
  treeNodes,
  treeSearch,
} = mixed;
const t = useTranslator();
const { token } = theme.useToken();
const searchLabel = computed(() => t.value('mixed.search', 'Search tree...'));
const focusedKey = ref<string>();
// Keep filtered rows in sync when the query changes during expansion.
const treeMotion = { css: false };

function toTreeData(nodes: MixedTreeNode[]): TreeNode[] {
  return nodes.map((node) => ({
    key: node.nodeId,
    title: node.title,
    node,
    children: node.children?.length ? toTreeData(node.children) : undefined,
  }));
}

const treeData = computed(() => toTreeData(treeNodes.value));
const treeNodesById = computed(
  () => new Map(flattenMixedTree(treeNodes.value).map((node) => [node.nodeId, node])),
);
const keyboardActiveKey = computed(() => {
  const key = focusedKey.value;
  if (key === undefined) return undefined;
  return treeNodesById.value.has(key) ? key : activeNodeId.value;
});
const expandedKeys = computed(() =>
  treeSearch.value.trim() ? [...treeNodesById.value.keys()] : openedNodeIds.value,
);

function setFocusedKey(key: string | number | null) {
  focusedKey.value = key == null ? undefined : String(key);
}

function select([key]: Array<string | number>) {
  const node = treeNodesById.value.get(String(key));
  if (node) selectSegments(node.segments);
}

function expand(keys: Array<string | number>) {
  if (!treeSearch.value.trim()) openedNodeIds.value = keys.map(String);
}
</script>

<style scoped>
.jsonforms-antdv-mixed-tree-search {
  width: 100%;
  margin-block-end: 0.75rem;
}

.jsonforms-antdv-mixed-tree {
  min-width: 0;
}

.rename-error {
  color: v-bind('token.colorError');
  font-size: v-bind('token.fontSizeSM + "px"');
}
</style>
