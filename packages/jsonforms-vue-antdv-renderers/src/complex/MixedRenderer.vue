<template>
  <div v-if="control.visible" ref="mixedRoot" class="jsonforms-antdv-mixed">
    <MixedTypeSelect
      v-if="!showStructuredPanel"
      :id="`${control.id}-input-selector`"
      class="jsonforms-antdv-mixed-selector-field"
      v-bind="selectorPresentation"
      :value="selectValue"
      :items="mixedTypeOptions"
      :clearable="canClear"
      :disabled="!control.enabled || control.readonly"
      :invalid="!!control.errors"
      @change="handleSelectChange"
      @focus="handleFocus"
      :nested="isNestedComplexType"
      @navigate="selectCurrentPath"
      @blur="handleBlur"
    >
      <template v-if="primitiveBranch" #value>
        <DispatchRenderer
          class="jsonforms-antdv-mixed-content"
          :schema="primitiveBranch.schema"
          :uischema="primitiveBranch.uischema"
          :path="primitiveBranch.path"
          :renderers="control.renderers"
          :cells="control.cells"
          :enabled="control.enabled"
          :readonly="control.readonly"
        />
      </template>
    </MixedTypeSelect>

    <MixedTypeConfirmation
      v-if="needsConfirmation"
      :id="`${control.id}-type-confirmation`"
      @confirm="confirmTypeChange"
      @cancel="cancelTypeChange"
    />

    <Modal
      v-if="needsDeleteConfirmation"
      :open="true"
      :get-container="false"
      :title="t('confirm.delete.title', 'Delete value?')"
      :ok-text="t('confirm.accept', 'Confirm')"
      :cancel-text="t('confirm.decline', 'Cancel')"
      :ok-button-props="{ danger: true }"
      @ok="confirmDelete"
      @cancel="cancelDelete"
    >
      {{ deleteConfirmationMessage }}
    </Modal>

    <Collapse
      v-if="showStructuredPanel"
      :active-key="expanded ? ['value'] : []"
      :collapsible="collapsible ? undefined : 'disabled'"
      :class="['jsonforms-antdv-mixed-panel', { 'jsonforms-antdv-mixed-tree-panel': showTreeView }]"
      expand-icon-position="end"
      @change="expanded = Array.isArray($event) && $event.includes('value')"
    >
      <CollapsePanel key="value" :show-arrow="collapsible" @keydown.space="activateCollapseHeader">
        <template #header>
          <div @click.stop @keypress.stop>
            <MixedTypeSelect
              :id="`${control.id}${showTreeView ? '-tree' : ''}-input-selector`"
              class="jsonforms-antdv-mixed-selector-field jsonforms-antdv-mixed-structured-selector"
              v-bind="selectorPresentation"
              :value="selectValue"
              :items="mixedTypeOptions"
              :clearable="canClear"
              :disabled="!control.enabled || control.readonly"
              :invalid="!!control.errors"
              @change="handleSelectChange"
              @focus="handleFocus"
              @blur="handleBlur"
            />
          </div>
        </template>
        <MixedTreeSplitPane
          v-if="showTreeView"
          class="jsonforms-antdv-mixed-tree-layout"
          :initial-width="25"
        >
          <template #tree>
            <MixedTreeViewport pane="tree" class="jsonforms-antdv-mixed-tree-pane">
              <div class="jsonforms-antdv-mixed-tree-toolbar">
                <Input
                  v-model:value="treeSearch"
                  allow-clear
                  class="jsonforms-antdv-mixed-tree-search"
                  placeholder="Search tree..."
                />
              </div>
              <Tree
                block-node
                show-line
                class="jsonforms-antdv-mixed-tree"
                :tree-data="antdvTreeData"
                :expanded-keys="effectiveExpandedKeys"
                :selected-keys="[activeNodeId]"
                @expand="handleTreeExpand"
                @select="handleTreeSelect"
              >
                <template #title="slotProps">
                  <MixedTreeTitle
                    v-model:rename-value="renameValue"
                    :node="slotTreeNode(slotProps)"
                    :title="slotProps.title"
                    :primitive-toggle-label="primitiveToggleLabel"
                    :show-primitives="showPrimitivesInTree"
                    @toggle-primitives="toggleShowPrimitives"
                    :renaming="renamingNodeId === slotTreeNode(slotProps)?.nodeId"
                    @start-rename="startSlotRename(slotProps)"
                    @commit-rename="commitSlotRename(slotProps)"
                    @cancel-rename="cancelRename"
                    @delete="deleteSlotNode(slotProps)"
                  />
                </template>
              </Tree>
              <div v-if="renameError" class="jsonforms-antdv-control-error">
                {{ renameError }}
              </div>
            </MixedTreeViewport>
          </template>
          <template #detail>
            <MixedTreeViewport pane="detail" class="jsonforms-antdv-mixed-detail-pane">
              <MixedTreeBreadcrumbs :items="breadcrumbs" @navigate="selectSegments" />
              <MixedTreeDetail
                v-if="selectedNode && detail"
                :key="selectedNode.nodeId"
                :node="selectedNode"
                :detail="detail"
                :root-value="control.data"
                :root-schema="control.rootSchema"
                :renderers="control.renderers"
                :cells="control.cells"
                :update-node="updateIsolatedNode"
                :dynamic-property-context="IsDynamicPropertyContext"
                content-class="jsonforms-antdv-mixed-content"
                @navigate="selectSegments"
              >
                <template #type-selector="{ selector }">
                  <MixedTypeSelect v-bind="selector" compact />
                </template>
              </MixedTreeDetail>
            </MixedTreeViewport>
          </template>
        </MixedTreeSplitPane>
        <DispatchRenderer
          v-else-if="schema && uischema"
          class="jsonforms-antdv-mixed-content"
          :schema="schema"
          :uischema="uischema"
          :path="selected?.path ?? props.path"
          :renderers="control.renderers"
          :cells="control.cells"
          :enabled="control.enabled"
          :readonly="control.readonly"
        />
      </CollapsePanel>
    </Collapse>

    <DispatchRenderer
      v-else-if="showStandaloneBranch && schema && uischema"
      class="jsonforms-antdv-mixed-content"
      :schema="schema"
      :uischema="uischema"
      :path="selected?.path ?? props.path"
      :renderers="control.renderers"
      :cells="control.cells"
      :enabled="control.enabled"
      :readonly="control.readonly"
    />
  </div>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  MixedTreeDetail,
  MixedTreeSplitPane,
  MixedTreeViewport,
  MixedTypeConfirmation,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  flattenMixedTree,
  useMixedControl,
  type MixedTreeNode,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { Button, Collapse, CollapsePanel, Input, Modal, Tree, theme } from 'ant-design-vue';
import { computed, useTemplateRef, provide } from 'vue';
import MixedTreeBreadcrumbs from './components/MixedTreeBreadcrumbs.vue';
import MixedTreeTitle from './components/MixedTreeTitle.vue';
import { activateCollapseHeader } from '../layouts/common';
import MixedTypeSelect from './components/MixedTypeSelect.vue';
import { IsDynamicPropertyContext, useAntdvControl } from '../util';

interface AntdvTreeNode {
  key: string;
  title: string;
  node: MixedTreeNode;
  children?: AntdvTreeNode[];
}

const props = defineProps(rendererProps<ControlElement>());
const input = useAntdvControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const mixedRoot = useTemplateRef<HTMLElement>('mixedRoot');
const t = useTranslator();
const { token } = theme.useToken();

provide(IsDynamicPropertyContext, true);

const { control, appliedOptions, clearable, handleBlur, handleFocus } = input;
const {
  collapsible,
  expanded,
  canClear,
  needsConfirmation,
  confirmTypeChange,
  cancelTypeChange,
  selectValue,
  selected,
  mixedTypeOptions,
  schema,
  uischema,
  showStandaloneBranch,
  detail,
  primitiveToggleLabel,
  primitiveBranch,
  showStructuredPanel,
  selectorPresentation,
  handleSelectChange,
  activeNodeId,
  breadcrumbs,
  cancelDelete,
  cancelRename,
  commitRename,
  confirmDelete,
  deleteConfirmationMessage,
  deleteNode,
  needsDeleteConfirmation,
  isNestedComplexType,
  openedNodeIds,
  renameError,
  renameValue,
  renamingNodeId,
  selectedNode,
  selectSegments,
  selectCurrentPath,
  showPrimitivesInTree,
  showTreeView,
  startRename,
  toggleShowPrimitives,
  treeNodes,
  treeSearch,
  updateIsolatedNode,
} = useMixedControl({
  ...input,
  mixedRoot,
  schema: () => props.schema,
  clearable: () => clearable.value,
  restrict: () => appliedOptions.value.restrict !== false,
});

const toAntdvTreeData = (nodes: MixedTreeNode[]): AntdvTreeNode[] =>
  nodes.map((node) => ({
    key: node.nodeId,
    title: node.title,
    node,
    children: node.children?.length ? toAntdvTreeData(node.children) : undefined,
  }));

const antdvTreeData = computed(() => toAntdvTreeData(treeNodes.value));
const treeNodeById = computed(
  () => new Map(flattenMixedTree(treeNodes.value).map((node) => [node.nodeId, node])),
);
const effectiveExpandedKeys = computed(() => {
  if (treeSearch.value.trim()) {
    return flattenMixedTree(treeNodes.value).map((node) => node.nodeId);
  }
  return openedNodeIds.value;
});

const slotTreeNode = (slotProps: any): MixedTreeNode | undefined => {
  const key = slotProps?.key ?? slotProps?.eventKey ?? slotProps?.dataRef?.key;
  return (
    slotProps?.dataRef?.node ??
    slotProps?.node ??
    (key !== undefined ? treeNodeById.value.get(String(key)) : undefined)
  );
};

const handleTreeSelect = (selectedKeys: unknown[]) => {
  const key = selectedKeys[0];
  if (key !== undefined) {
    const node = treeNodeById.value.get(String(key));
    if (node) selectSegments(node.segments);
  }
};

const handleTreeExpand = (expandedKeys: unknown[]) => {
  if (!treeSearch.value.trim()) openedNodeIds.value = expandedKeys.map((key) => String(key));
};

const startSlotRename = (slotProps: any) => {
  const node = slotTreeNode(slotProps);
  if (node) {
    startRename(node);
  }
};

const commitSlotRename = (slotProps: any) => {
  const node = slotTreeNode(slotProps);
  if (node) {
    commitRename(node);
  }
};

const deleteSlotNode = (slotProps: any) => {
  const node = slotTreeNode(slotProps);
  if (node) {
    deleteNode(node);
  }
};
</script>

<style scoped>
.jsonforms-antdv-mixed {
  display: grid;
  gap: 0.4rem;
  margin-block: 0.75rem;
  min-width: 0;
}

.jsonforms-antdv-mixed-selector-field {
  display: grid;
  gap: 0.35rem;
  min-width: 0;
}

.jsonforms-antdv-mixed-tree-search {
  width: 100%;
  max-width: none;
}

.jsonforms-antdv-control-error {
  color: v-bind('token.colorError');
  font-size: v-bind('token.fontSizeSM + "px"');
}

.jsonforms-antdv-mixed-panel {
  min-width: 0;
}

.jsonforms-antdv-mixed-structured-selector {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 18rem) auto;
  justify-content: start;
  column-gap: 0.75rem;
}

.jsonforms-antdv-mixed-structured-selector > :deep(label) {
  order: 1;
}

.jsonforms-antdv-mixed-structured-selector > :deep(.jsonforms-mixed-type-feedback) {
  grid-column: 1 / -1;
  order: 2;
}

.jsonforms-antdv-mixed-tree-toolbar {
  margin-block-end: 0.75rem;
}

.jsonforms-antdv-mixed-tree-layout {
  min-height: 18rem;
  min-width: 0;
}

.jsonforms-antdv-mixed-tree-pane,
.jsonforms-antdv-mixed-detail-pane {
  min-width: 0;
  border: 1px solid v-bind('token.colorBorderSecondary');
  border-radius: v-bind('token.borderRadiusLG + "px"');
  background: v-bind('token.colorBgContainer');
  padding: 0.75rem;
}

.jsonforms-antdv-mixed-tree {
  min-width: 0;
}

.jsonforms-antdv-mixed-tree-layout :deep(.mixed-tree-splitter) {
  align-self: stretch;
  width: 6px;
  background: linear-gradient(v-bind('token.colorBorder'), v-bind('token.colorBorder')) center / 1px
    100% no-repeat;
}

.jsonforms-antdv-mixed-tree-layout :deep(.mixed-tree-splitter):hover,
.jsonforms-antdv-mixed-tree-layout :deep(.mixed-tree-splitter):focus-visible {
  background:
    linear-gradient(v-bind('token.colorPrimary'), v-bind('token.colorPrimary')) center / 2px 100%
      no-repeat,
    rgb(22 119 255 / 0.08);
}

.jsonforms-antdv-mixed-content {
  min-width: 0;
}

.jsonforms-antdv-mixed-selector-field
  :deep(.jsonforms-mixed-type-value > .jsonforms-antdv-control-item) {
  margin-block-end: 0;
}

@media (max-width: 720px) {
  .jsonforms-antdv-mixed-tree-layout {
    --mixed-tree-columns: minmax(0, 1fr);
  }

  .jsonforms-antdv-mixed-tree-layout :deep(.mixed-tree-splitter) {
    display: none;
  }
}
</style>
