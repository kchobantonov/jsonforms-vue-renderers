<template>
  <VTextField
    v-model="treeSearch"
    :placeholder="t('mixed.search', 'Search tree...')"
    :aria-label="t('mixed.search', 'Search tree...')"
    density="compact"
    hide-details
  />
  <VTreeview
    class="jsonforms-vuetify-mixed-navigator"
    :aria-label="t('mixed.treeLabel', 'Value structure')"
    :items="items"
    item-value="nodeId"
    :opened="opened"
    :activated="[activeNodeId]"
    :open-on-click="false"
    active-strategy="single-independent"
    density="compact"
    activatable
    @update:opened="updateOpened"
    @update:activated="updateActivated"
    @keydown.capture="focusTreeParentInShadow"
  >
    <template #toggle="{ props: toggle, item }">
      <VBtn
        v-bind="toggle"
        :aria-label="
          opened.includes(item.nodeId)
            ? t('mixed.collapse', 'Collapse')
            : t('mixed.expand', 'Expand')
        "
        :disabled="searching"
        :tabindex="0"
        size="x-small"
      />
    </template>
    <template #title="{ item }">
      <VTextField
        v-if="renamingNodeId === item.nodeId"
        v-model="renameValue"
        :aria-label="t('mixed.rename', 'Rename')"
        :error-messages="renameError ?? undefined"
        class="jsonforms-vuetify-mixed-rename-input"
        density="compact"
        hide-details="auto"
        autofocus
        @click.stop
        v-on="renameInputEvents(item)"
      />
      <span v-else class="jsonforms-vuetify-mixed-tree-label">
        <JsonTypeIcon :type="item.jsonType" />
        <span>{{ item.title }}</span>
        <PropertyNameIndicator
          :name="item.segments[item.segments.length - 1] ?? ''"
          :message="propertyNameMessage(item)"
          :tooltip="ActionTooltip"
        />
      </span>
    </template>
    <template #append="{ item }">
      <VTooltip v-if="item.segments.length === 0" :text="primitiveToggleLabel" open-on-focus>
        <template #activator="{ props: activator }">
          <VBtn
            v-bind="activator"
            :aria-label="primitiveToggleLabel"
            :aria-pressed="showPrimitivesInTree"
            data-primitive-toggle
            :icon="showPrimitivesInTree ? 'mdi-eye' : 'mdi-eye-off'"
            variant="text"
            size="x-small"
            @click.stop="togglePrimitives"
          />
        </template>
      </VTooltip>
      <VBtn
        v-if="item.canRename"
        class="jsonforms-vuetify-mixed-row-action"
        :aria-label="t('mixed.rename', 'Rename')"
        icon="mdi-pencil"
        variant="text"
        size="x-small"
        @click.stop="startRename(item)"
      />
      <VBtn
        v-if="item.canDelete"
        class="jsonforms-vuetify-mixed-row-action"
        :aria-label="t('mixed.delete', 'Delete')"
        :icon="icons.current.value.itemDelete"
        color="error"
        variant="text"
        size="x-small"
        @click.stop="deleteNode(item)"
      />
    </template>
  </VTreeview>
</template>

<script setup lang="ts">
import ActionTooltip from '../components/ActionTooltip.vue';
import { JsonTypeIcon, PropertyNameIndicator } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  flattenMixedTree,
  type MixedTreeNode,
  type useMixedTree,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { useTranslator } from '@jsonforms/vue';
import { computed, nextTick } from 'vue';
import { VBtn, VTextField, VTooltip, VTreeview } from 'vuetify/components';
import { useIcons } from '../icons';
import { focusTreeParentInShadow } from '../util/focusTreeParentInShadow';

const props = defineProps<{ tree: ReturnType<typeof useMixedTree> }>();
const t = useTranslator();
const icons = useIcons();
const {
  activeNodeId,
  deleteNode,
  openedNodeIds,
  primitiveToggleLabel,
  renameError,
  propertyNameMessage,
  renameInputEvents,
  renameValue,
  renamingNodeId,
  selectSegments,
  showPrimitivesInTree,
  startRename,
  toggleShowPrimitives,
  treeNodes,
  treeSearch,
} = props.tree;

const searching = computed(() => Boolean(treeSearch.value.trim()));
const visibleNodes = computed(() => flattenMixedTree(treeNodes.value));
const items = computed(() => treeNodes.value.map(toTreeItem));
const opened = computed(() =>
  searching.value
    ? visibleNodes.value.filter((node) => node.children?.length).map((node) => node.nodeId)
    : openedNodeIds.value,
);

function toTreeItem(node: MixedTreeNode): MixedTreeNode & { props: Record<string, unknown> } {
  return {
    ...node,
    children: node.children?.length ? node.children.map(toTreeItem) : undefined,
    props: {
      'aria-label': node.title || t.value('mixed.treeLabel', 'Value structure'),
      'data-mixed-tree-root': node.segments.length === 0 || undefined,
    },
  };
}

function updateOpened(ids: string[]) {
  if (!searching.value) openedNodeIds.value = ids;
}

function updateActivated([id]: string[]) {
  const node = visibleNodes.value.find((item) => item.nodeId === id);
  if (node) selectSegments(node.segments);
}

async function togglePrimitives(event: MouseEvent) {
  const button = event.currentTarget as HTMLButtonElement;
  const tree = button.closest('[role="tree"]');
  toggleShowPrimitives();
  await nextTick();
  // Filtering can replace the root item when it gains or loses its children.
  if (!button.isConnected) tree?.querySelector<HTMLElement>('[data-primitive-toggle]')?.focus();
}
</script>

<style scoped>
.jsonforms-vuetify-mixed-navigator {
  background: transparent;
  overflow: visible;
}

.jsonforms-vuetify-mixed-tree-label {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.jsonforms-vuetify-mixed-tree-label span {
  overflow: hidden;
  text-overflow: ellipsis;
}

.jsonforms-vuetify-mixed-navigator :deep([role='treeitem']:hover),
.jsonforms-vuetify-mixed-navigator :deep([role='treeitem']:focus-within) {
  --mixed-action-opacity: 1;
}

.jsonforms-vuetify-mixed-row-action {
  opacity: var(--mixed-action-opacity, 0);
}

@media (hover: none) {
  .jsonforms-vuetify-mixed-row-action {
    opacity: 1;
  }
}
</style>
