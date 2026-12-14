<template>
  <li
    class="jsonforms-vuetify-mixed-tree-row"
    :data-mixed-tree-root="depth === 0 || undefined"
    :style="{ paddingInlineStart: `${Math.min(depth, 6) * 0.85}rem` }"
  >
    <VBtn
      v-if="node.children?.length"
      :aria-label="
        openedNodeIds.includes(node.nodeId)
          ? t('mixed.collapse', 'Collapse')
          : t('mixed.expand', 'Expand')
      "
      :aria-expanded="expanded"
      :disabled="searching"
      :icon="expanded ? 'mdi-chevron-down' : 'mdi-chevron-right'"
      variant="text"
      size="x-small"
      @click="toggleNodeOpen(node)"
    />
    <VTextField
      v-if="renaming"
      v-model="renameValue"
      :aria-label="t('mixed.rename', 'Rename')"
      :error-messages="renameError ?? undefined"
      class="jsonforms-vuetify-mixed-rename-input"
      density="compact"
      hide-details="auto"
      autofocus
      @keydown.enter.prevent="commitRename(node)"
      @keydown.esc.prevent="cancelRename"
      @blur="commitRename(node)"
    />
    <VBtn
      v-else
      class="jsonforms-vuetify-mixed-tree-label"
      :active="selected"
      :aria-pressed="selected"
      variant="text"
      size="small"
      @click="selectSegments(node.segments)"
    >
      <JsonTypeIcon :type="node.jsonType" />
      <span>{{ node.title }}</span>
    </VBtn>
    <VTooltip v-if="depth === 0" :text="primitiveToggleLabel" location="bottom" open-on-focus>
      <template #activator="{ props: activator }">
        <VBtn
          v-bind="activator"
          :aria-label="primitiveToggleLabel"
          :aria-pressed="showPrimitivesInTree"
          :icon="showPrimitivesInTree ? 'mdi-eye' : 'mdi-eye-off'"
          variant="text"
          size="x-small"
          @click.stop="toggleShowPrimitives"
        />
      </template>
    </VTooltip>
    <VBtn
      v-if="node.canRename"
      class="jsonforms-vuetify-mixed-row-action"
      :aria-label="t('mixed.rename', 'Rename')"
      icon="mdi-pencil"
      variant="text"
      size="x-small"
      @click="startRename(node)"
    />
    <VBtn
      v-if="node.canDelete"
      class="jsonforms-vuetify-mixed-row-action"
      :aria-label="t('mixed.delete', 'Delete')"
      icon="mdi-delete-outline"
      color="error"
      variant="text"
      size="x-small"
      @click="deleteNode(node)"
    />
  </li>
</template>

<script setup lang="ts">
import { JsonTypeIcon } from '@chobantonov/jsonforms-vue-extended-renderers';
import { type MixedTreeNode, type useMixedTree } from '@chobantonov/jsonforms-vue-renderer-common';
import { useTranslator } from '@jsonforms/vue';
import { computed } from 'vue';
import { VBtn, VTextField, VTooltip } from 'vuetify/components';

const props = defineProps<{
  node: MixedTreeNode;
  depth: number;
  tree: ReturnType<typeof useMixedTree>;
}>();
const t = useTranslator();
const {
  activeNodeId,
  cancelRename,
  commitRename,
  deleteNode,
  openedNodeIds,
  renameError,
  renameValue,
  renamingNodeId,
  selectSegments,
  startRename,
  toggleNodeOpen,
  treeSearch,
  primitiveToggleLabel,
  showPrimitivesInTree,
  toggleShowPrimitives,
} = props.tree;
const searching = computed(() => Boolean(treeSearch.value.trim()));
const expanded = computed(() => searching.value || openedNodeIds.value.includes(props.node.nodeId));
const renaming = computed(() => renamingNodeId.value === props.node.nodeId);
const selected = computed(() => activeNodeId.value === props.node.nodeId);
</script>

<style scoped>
.jsonforms-vuetify-mixed-tree-row {
  display: flex;
  align-items: center;
}

.jsonforms-vuetify-mixed-tree-label {
  flex: 1;
  min-width: 0;
  justify-content: flex-start;
  text-transform: none;
  letter-spacing: normal;
}

.jsonforms-vuetify-mixed-tree-label :deep(.v-btn__content) {
  min-width: 0;
  overflow: hidden;
  gap: 0.35rem;
}

.jsonforms-vuetify-mixed-tree-label span {
  overflow: hidden;
  text-overflow: ellipsis;
}

.jsonforms-vuetify-mixed-row-action {
  opacity: 0;
}

.jsonforms-vuetify-mixed-tree-row:hover .jsonforms-vuetify-mixed-row-action,
.jsonforms-vuetify-mixed-tree-row:focus-within .jsonforms-vuetify-mixed-row-action {
  opacity: 1;
}

@media (hover: none) {
  .jsonforms-vuetify-mixed-row-action {
    opacity: 1;
  }
}
</style>
