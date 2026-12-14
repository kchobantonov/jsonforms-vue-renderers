<template>
  <MixedTreeViewport pane="tree" class="jsonforms-shadcn-mixed-tree-pane">
    <div class="jsonforms-shadcn-mixed-tree-toolbar">
      <Input
        v-model="treeSearch"
        class="jsonforms-shadcn-input jsonforms-shadcn-mixed-tree-search"
        :aria-label="searchLabel"
        :placeholder="searchLabel"
      />
    </div>
    <TreeRoot
      v-slot="{ flattenItems }"
      as="div"
      :aria-label="t('mixed.treeLabel', 'Value structure')"
      :items="treeNodes"
      :get-key="nodeKey"
      :get-children="nodeChildren"
      :model-value="selectedNode"
      :expanded="expanded"
      @update:expanded="setExpanded"
    >
      <TreeItem
        v-for="item in flattenItems"
        :key="item._id"
        v-bind="item.bind"
        as-child
        :aria-label="item.value.title || t('mixed.treeLabel', 'Value structure')"
        @select.prevent="selectSegments(item.value.segments)"
        @toggle="handleToggle"
      >
        <MixedTreeRow
          v-model:rename-value="renameValue"
          :node="item.value"
          :depth="item.level - 1"
          :primitive-toggle-label="primitiveToggleLabel"
          :show-primitives="showPrimitivesInTree"
          :active="activeNodeId === item._id"
          :opened="expanded.includes(item._id)"
          :filter-active="filterActive"
          :renaming="renamingNodeId === item._id"
          @toggle="toggleNodeOpen(item.value)"
          @toggle-primitives="toggleShowPrimitives"
          @start-rename="startRename(item.value)"
          @commit-rename="commitRename(item.value)"
          @cancel-rename="cancelRename"
          @delete="deleteNode(item.value)"
        />
      </TreeItem>
    </TreeRoot>
    <div v-if="renameError" role="alert" class="jsonforms-shadcn-control-error">
      {{ renameError }}
    </div>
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
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { TreeItem, TreeRoot } from 'reka-ui';
import { computed } from 'vue';
import MixedTreeRow from './MixedTreeRow.vue';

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
  selectedNode,
  selectSegments,
  showPrimitivesInTree,
  startRename,
  toggleNodeOpen,
  toggleShowPrimitives,
  treeNodes,
  treeSearch,
} = mixed;
const t = useTranslator();
const searchLabel = computed(() => t.value('mixed.search', 'Search tree...'));
const filterActive = computed(() => !!treeSearch.value.trim());
const nodeKey = (node: MixedTreeNode) => node.nodeId;
const nodeChildren = (node: MixedTreeNode) => (node.children?.length ? node.children : undefined);
const visibleBranchIds = computed(
  () => new Set(flattenMixedTree(treeNodes.value).filter(nodeChildren).map(nodeKey)),
);
const expanded = computed(() =>
  filterActive.value
    ? [...visibleBranchIds.value]
    : openedNodeIds.value.filter((id) => visibleBranchIds.value.has(id)),
);

function setExpanded(keys: string[]) {
  if (filterActive.value) return;
  const hiddenIds = openedNodeIds.value.filter((id) => !visibleBranchIds.value.has(id));
  openedNodeIds.value = [...hiddenIds, ...keys];
}

function handleToggle(event: CustomEvent<{ originalEvent: Event }>) {
  if (filterActive.value || event.detail.originalEvent.type === 'click') event.preventDefault();
}
</script>
