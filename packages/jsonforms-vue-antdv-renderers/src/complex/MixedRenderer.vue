<template>
  <div v-if="control.visible" class="jsonforms-antdv-mixed">
    <div
      v-if="!showTreeView"
      class="jsonforms-antdv-mixed-selector-row"
      :class="{ 'jsonforms-antdv-mixed-selector-row-inline': showPrimitiveInline }"
    >
      <MixedTypeSelector
        :id="`${control.id}-input-selector`"
        field-class="jsonforms-antdv-mixed-selector-field"
        label-class="jsonforms-antdv-control-label"
        select-class="jsonforms-antdv-native-select jsonforms-antdv-mixed-selector"
        :label="displayLabel"
        :value="selectValue"
        :items="mixedTypeOptions"
        :required="control.required && !appliedOptions.hideRequiredAsterisk"
        :clearable="clearable"
        :disabled="!control.enabled || control.readonly"
        :invalid="!!control.errors"
        @change="handleSelectChange"
        @focus="handleFocus"
        @blur="handleBlur"
      />

      <DispatchRenderer
        v-if="showPrimitiveInline && schema && uischema"
        class="jsonforms-antdv-mixed-content jsonforms-antdv-mixed-inline-content"
        :schema="schema"
        :uischema="uischema"
        :path="path"
        :renderers="control.renderers"
        :cells="control.cells"
        :enabled="control.enabled"
        :readonly="control.readonly"
      />
    </div>

    <div v-if="control.errors" class="jsonforms-antdv-control-error">
      {{ control.errors }}
    </div>

    <details
      v-if="showTreeView"
      class="jsonforms-antdv-mixed-panel jsonforms-antdv-mixed-tree-panel"
      :open="treePanelOpen"
      @toggle="handleTreePanelToggle"
    >
      <summary class="jsonforms-antdv-mixed-summary jsonforms-antdv-mixed-tree-summary">
        <MixedTypeSelector
          :id="`${control.id}-tree-input-selector`"
          field-class="jsonforms-antdv-mixed-selector-field"
          label-class="jsonforms-antdv-control-label"
          select-class="jsonforms-antdv-native-select jsonforms-antdv-mixed-selector"
          :label="displayLabel"
          :value="selectValue"
          :items="mixedTypeOptions"
          :required="control.required && !appliedOptions.hideRequiredAsterisk"
          :clearable="clearable"
          :disabled="!control.enabled || control.readonly"
          :invalid="!!control.errors"
          @click.stop
          @change="handleSelectChange"
          @focus="handleFocus"
          @blur="handleBlur"
        />
      </summary>
      <div
        ref="splitterRoot"
        class="jsonforms-antdv-mixed-tree-layout"
        :style="splitterStyle"
      >
        <div class="jsonforms-antdv-mixed-tree-pane">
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
            :filter-tree-node="filterTreeNode"
            @expand="handleTreeExpand"
            @select="handleTreeSelect"
          >
            <template #title="slotProps">
              <div class="jsonforms-antdv-mixed-tree-title">
                <Input
                  v-if="renamingNodeId === slotTreeNode(slotProps)?.nodeId"
                  v-model:value="renameValue"
                  class="jsonforms-antdv-mixed-rename-input"
                  size="small"
                  autofocus
                  @click.stop
                  @keydown.stop.enter="commitSlotRename(slotProps)"
                  @keydown.stop.esc="cancelRename"
                  @blur="commitSlotRename(slotProps)"
                />
                <template v-else>
                  <JsonTypeIcon
                    v-if="slotTreeNode(slotProps)?.jsonType"
                    class="jsonforms-antdv-mixed-tree-type"
                    :type="slotTreeNode(slotProps)!.jsonType"
                  />
                  <span class="jsonforms-antdv-mixed-tree-label">
                    {{ slotTreeNode(slotProps)?.title ?? slotProps.title }}
                  </span>
                </template>

                <div class="jsonforms-antdv-mixed-tree-actions">
                  <Button
                    v-if="slotTreeNode(slotProps)?.control.path === control.path"
                    class="jsonforms-antdv-mixed-tree-action"
                    size="small"
                    type="text"
                    shape="circle"
                    :aria-label="showPrimitivesInTree ? 'Hide primitives' : 'Show primitives'"
                    :aria-pressed="showPrimitivesInTree"
                    :title="showPrimitivesInTree ? 'Hide primitives' : 'Show primitives'"
                    @click.stop="toggleShowPrimitives"
                  >
                    <MixedTreeIcon :name="showPrimitivesInTree ? 'eye' : 'eye-off'" :size="12" />
                  </Button>
                  <Button
                    v-if="slotTreeNode(slotProps)?.canRename"
                    class="jsonforms-antdv-mixed-tree-action jsonforms-antdv-mixed-tree-secondary-action"
                    size="small"
                    type="text"
                    shape="circle"
                    aria-label="Rename"
                    title="Rename"
                    @click.stop="startSlotRename(slotProps)"
                  >
                    <MixedTreeIcon name="pencil" :size="12" />
                  </Button>
                  <Button
                    v-if="slotTreeNode(slotProps)?.canDelete"
                    class="jsonforms-antdv-mixed-tree-action jsonforms-antdv-mixed-tree-secondary-action"
                    danger
                    size="small"
                    type="text"
                    shape="circle"
                    aria-label="Delete"
                    title="Delete"
                    @click.stop="deleteSlotNode(slotProps)"
                  >
                    <MixedTreeIcon name="trash" :size="12" />
                  </Button>
                </div>
              </div>
            </template>
          </Tree>
          <div v-if="renameError" class="jsonforms-antdv-control-error">
            {{ renameError }}
          </div>
        </div>
        <div
          class="jsonforms-antdv-mixed-splitter"
          role="separator"
          tabindex="0"
          aria-orientation="vertical"
          aria-valuemin="15"
          aria-valuemax="70"
          :aria-valuenow="Math.round(treePanePercent)"
          @pointerdown="startSplitterDrag"
          @keydown.left.prevent="nudgeSplitter(-5)"
          @keydown.right.prevent="nudgeSplitter(5)"
        />
        <div class="jsonforms-antdv-mixed-detail-pane">
          <div class="jsonforms-antdv-mixed-detail-header">
            {{ selectedNode?.title ?? computedLabel }}
          </div>
          <DispatchRenderer
            v-if="selectedNode"
            class="jsonforms-antdv-mixed-content"
            :schema="selectedNode.control.schema"
            :uischema="selectedNode.control.uischema"
            :path="selectedNode.control.path"
            :renderers="control.renderers"
            :cells="control.cells"
            :enabled="selectedNode.control.enabled"
            :readonly="selectedNode.control.readonly"
          />
        </div>
      </div>
    </details>

    <Button
      v-else-if="isNestedComplexType"
      class="jsonforms-antdv-mixed-view-button"
      :disabled="!navigationContext"
      @click="selectCurrentPath"
    >
      View in tree
    </Button>

    <details
      v-else-if="isComplexSelected && schema && uischema && !hideDispatch"
      class="jsonforms-antdv-mixed-panel"
      :open="complexPanelOpen"
      @toggle="handleComplexPanelToggle"
    >
      <summary class="jsonforms-antdv-mixed-summary">{{ computedLabel }}</summary>
      <DispatchRenderer
        class="jsonforms-antdv-mixed-content"
        :schema="schema"
        :uischema="uischema"
        :path="path"
        :renderers="control.renderers"
        :cells="control.cells"
        :enabled="control.enabled"
        :readonly="control.readonly"
      />
    </details>

    <DispatchRenderer
      v-else-if="!showPrimitiveInline && schema && uischema && !hideDispatch"
      class="jsonforms-antdv-mixed-content"
      :schema="schema"
      :uischema="uischema"
      :path="path"
      :renderers="control.renderers"
      :cells="control.cells"
      :enabled="control.enabled"
      :readonly="control.readonly"
    />
  </div>
</template>

<script setup lang="ts">
import {
  createDefaultValue,
  type ControlElement,
} from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonForms,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import {
  createMixedRenderInfos,
  flattenMixedTree,
  getJsonDataType,
  JsonTypeIcon,
  MixedTreeIcon,
  MixedTypeSelector,
  schemaSupportsDataType,
  useMixedTree,
  type JsonDataType,
  type MixedTreeNode,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { Button, Input, Tree } from 'ant-design-vue';
import { computed, onBeforeUnmount, provide, ref, watch } from 'vue';
import { IsDynamicPropertyContext, useAntdvControl } from '../util';

interface AntdvTreeNode {
  key: string;
  title: string;
  node: MixedTreeNode;
  children?: AntdvTreeNode[];
}

const props = defineProps(rendererProps<ControlElement>());
const path = props.path;
const parentSchema = props.schema;
const input = useAntdvControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
);
const jsonforms = useJsonForms();
const t = useTranslator();

provide(IsDynamicPropertyContext, true);

const {
  control,
  appliedOptions,
  clearable,
  computedLabel,
  handleBlur,
  handleFocus,
  handleChange,
} = input;
const valueType = ref<JsonDataType | null>(getJsonDataType(control.value.data));
const treePanelOpen = ref(true);
const complexPanelOpen = ref(true);

const mixedRenderInfos = computed(() =>
  createMixedRenderInfos(
    parentSchema,
    control.value.schema,
    control.value.rootSchema,
    control.value.uischema,
    control.value.path,
    jsonforms.uischemas || [],
  )
    .filter((info) => info.uischema)
    .map((info, index) => ({ ...info, index })),
);

const matchingSchema = computed(() =>
  mixedRenderInfos.value.find((entry) =>
    schemaSupportsDataType(entry.resolvedSchema.type, valueType.value),
  ),
);
const selectedIndex = ref<number | undefined>(matchingSchema.value?.index);
const selectValue = computed(() =>
  selectedIndex.value === undefined ? '' : `${selectedIndex.value}`,
);
const mixedTypeOptions = computed(() =>
  mixedRenderInfos.value.map((info) => ({
    value: `${info.index}`,
    label: t.value(info.label, info.label),
  })),
);
const schema = computed(() =>
  selectedIndex.value === undefined
    ? undefined
    : mixedRenderInfos.value[selectedIndex.value]?.schema,
);
const resolvedSchema = computed(() =>
  selectedIndex.value === undefined
    ? undefined
    : mixedRenderInfos.value[selectedIndex.value]?.resolvedSchema,
);
const uischema = computed(() =>
  selectedIndex.value === undefined
    ? undefined
    : mixedRenderInfos.value[selectedIndex.value]?.uischema,
);
const isComplexSelected = computed(
  () =>
    resolvedSchema.value?.type === 'array' ||
    resolvedSchema.value?.type === 'object',
);
const hideDispatch = computed(
  () => resolvedSchema.value?.type === 'null' && control.value.data === null,
);
const {
  activeNodeId,
  cancelRename,
  commitRename,
  deleteNode,
  isNestedComplexType,
  navigationContext,
  openedNodeIds,
  renameError,
  renameValue,
  renamingNodeId,
  selectedNode,
  selectCurrentPath,
  showPrimitivesInTree,
  showTreeView,
  startRename,
  toggleShowPrimitives,
  treeNodes,
  treeSearch,
} = useMixedTree({
  control,
  computedLabel,
  resolvedSchema,
  valueType: computed(() => valueType.value),
  handleChange,
});
const showPrimitiveInline = computed(
  () =>
    !!schema.value &&
    !!uischema.value &&
    !hideDispatch.value &&
    !showTreeView.value &&
    !isNestedComplexType.value &&
    !isComplexSelected.value,
);
const displayLabel = computed(
  () => control.value.label ?? computedLabel.value.replace(/ \*$/, ''),
);

const toAntdvTreeData = (nodes: MixedTreeNode[]): AntdvTreeNode[] =>
  nodes.map((node) => ({
    key: node.nodeId,
    title: node.title,
    node,
    children: node.children?.length
      ? toAntdvTreeData(node.children)
      : undefined,
  }));

const antdvTreeData = computed(() => toAntdvTreeData(treeNodes.value));
const treeNodeById = computed(
  () =>
    new Map(
      flattenMixedTree(treeNodes.value).map((node) => [node.nodeId, node]),
    ),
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
    activeNodeId.value = String(key);
  }
};

const handleTreeExpand = (expandedKeys: unknown[]) => {
  openedNodeIds.value = expandedKeys.map((key) => String(key));
};

const filterTreeNode = (treeNode: any) => {
  const search = treeSearch.value.trim().toLowerCase();
  if (!search) {
    return false;
  }
  const node = slotTreeNode(treeNode);
  return (
    node?.title.toLowerCase().includes(search) ||
    node?.control.path.toLowerCase().includes(search) ||
    node?.jsonType.includes(search as JsonDataType) ||
    false
  );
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

const splitterRoot = ref<HTMLElement | null>(null);
const treePanePercent = ref(25);
const splitterStyle = computed(() => ({
  gridTemplateColumns: `${treePanePercent.value}% 6px minmax(0, 1fr)`,
}));

const setTreePanePercentFromClientX = (clientX: number) => {
  const rect = splitterRoot.value?.getBoundingClientRect();
  if (!rect || rect.width === 0) {
    return;
  }
  const next = ((clientX - rect.left) / rect.width) * 100;
  treePanePercent.value = Math.min(70, Math.max(15, next));
};

const handleSplitterPointerMove = (event: PointerEvent) => {
  setTreePanePercentFromClientX(event.clientX);
};

const stopSplitterDrag = () => {
  window.removeEventListener('pointermove', handleSplitterPointerMove);
  window.removeEventListener('pointerup', stopSplitterDrag);
  window.removeEventListener('pointercancel', stopSplitterDrag);
  document.body.style.cursor = '';
  document.body.style.userSelect = '';
};

const startSplitterDrag = (event: PointerEvent) => {
  event.preventDefault();
  setTreePanePercentFromClientX(event.clientX);
  document.body.style.cursor = 'col-resize';
  document.body.style.userSelect = 'none';
  window.addEventListener('pointermove', handleSplitterPointerMove);
  window.addEventListener('pointerup', stopSplitterDrag);
  window.addEventListener('pointercancel', stopSplitterDrag);
};

const nudgeSplitter = (amount: number) => {
  treePanePercent.value = Math.min(70, Math.max(15, treePanePercent.value + amount));
};

onBeforeUnmount(stopSplitterDrag);

watch(
  () => control.value.data,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      valueType.value = getJsonDataType(newValue);
      selectedIndex.value = matchingSchema.value?.index;
    }
  },
);

const handleSelectChange = (value: string) => {
  const nextIndex = value === '' ? undefined : Number(value);
  const nextType =
    nextIndex === undefined ? undefined : mixedRenderInfos.value[nextIndex]?.resolvedSchema.type;
  const nextData =
    nextIndex !== undefined
      ? createDefaultValue(
          mixedRenderInfos.value[nextIndex].resolvedSchema,
          control.value.rootSchema,
        )
      : undefined;

  handleChange(control.value.path, nextData);
  selectedIndex.value = nextIndex;
  valueType.value = getJsonDataType(nextData);
  activeNodeId.value = `$path:${control.value.path}`;
  if (nextType === 'object' || nextType === 'array') {
    treePanelOpen.value = true;
    complexPanelOpen.value = true;
  }
};

const handleTreePanelToggle = (event: Event) => {
  treePanelOpen.value = (event.currentTarget as HTMLDetailsElement).open;
};

const handleComplexPanelToggle = (event: Event) => {
  complexPanelOpen.value = (event.currentTarget as HTMLDetailsElement).open;
};
</script>

<style scoped>
.jsonforms-antdv-mixed {
  display: grid;
  gap: 0.4rem;
  margin-block: 0.75rem;
  min-width: 0;
}

.jsonforms-antdv-mixed-selector-row {
  display: grid;
  gap: 0.35rem;
  min-width: 0;
}

.jsonforms-antdv-mixed-selector-row-inline {
  align-items: start;
  gap: 1rem;
  grid-template-columns: minmax(10rem, 18rem) minmax(0, 1fr);
}

.jsonforms-antdv-mixed-selector-field {
  display: grid;
  gap: 0.35rem;
  min-width: 0;
}

.jsonforms-antdv-control-label {
  color: rgb(31 41 55);
  font-size: 0.92rem;
  font-weight: 650;
}

.jsonforms-antdv-control-label[data-required="true"]::after {
  content: " *";
  color: #dc2626;
}

.jsonforms-antdv-input,
.jsonforms-antdv-native-select {
  width: 100%;
  min-height: 2.35rem;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  background: #ffffff;
  color: rgb(17 24 39);
  font: inherit;
  padding: 0.45rem 0.65rem;
}

.jsonforms-antdv-mixed-selector {
  max-width: 18rem;
}

.jsonforms-antdv-mixed-tree-search {
  width: 100%;
  max-width: none;
}

.jsonforms-antdv-control-error {
  color: #dc2626;
  font-size: 0.82rem;
}

.jsonforms-antdv-button {
  min-height: 2.25rem;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  background: #ffffff;
  color: rgb(17 24 39);
  cursor: pointer;
  font: inherit;
  padding: 0.4rem 0.75rem;
}

.jsonforms-antdv-button-danger {
  border-color: #dc2626;
  color: #dc2626;
}

.jsonforms-antdv-button:disabled,
.jsonforms-antdv-input:disabled,
.jsonforms-antdv-native-select:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.jsonforms-antdv-mixed-panel,
.jsonforms-antdv-mixed-tree-toolbar {
  display: grid;
  gap: 0.75rem;
  min-width: 0;
}

.jsonforms-antdv-mixed-tree-toolbar {
  display: block;
  margin-block-end: 0.75rem;
}

.jsonforms-antdv-mixed-tree-panel {
  display: block;
  overflow: hidden;
  border: 1px solid #d9d9d9;
  border-radius: 8px;
}

.jsonforms-antdv-mixed-tree-summary {
  padding: 0.75rem;
}

.jsonforms-antdv-mixed-tree-panel[open] > .jsonforms-antdv-mixed-tree-summary {
  border-block-end: 1px solid #d9d9d9;
}

.jsonforms-antdv-mixed-tree-panel > .jsonforms-antdv-mixed-tree-layout {
  padding: 0.75rem;
}

.jsonforms-antdv-mixed-summary {
  color: rgb(100 116 139);
  cursor: pointer;
  font-size: 0.82rem;
  font-weight: 650;
}

.jsonforms-antdv-mixed-tree-layout {
  display: grid;
  grid-template-columns: 28% 6px minmax(0, 1fr);
  min-height: 18rem;
  min-width: 0;
}

.jsonforms-antdv-mixed-tree-pane,
.jsonforms-antdv-mixed-detail-pane {
  min-width: 0;
  border: 1px solid #d9d9d9;
  border-radius: 8px;
  background: #ffffff;
  padding: 0.75rem;
}

.jsonforms-antdv-mixed-tree-pane {
  overflow: auto;
}

.jsonforms-antdv-mixed-tree {
  min-width: 0;
}

.jsonforms-antdv-mixed-tree-title {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 2rem;
  min-width: 0;
  width: 100%;
}

.jsonforms-antdv-mixed-tree-label {
  flex: 1 1 auto;
  min-width: 0;
  color: rgb(17 24 39);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.jsonforms-antdv-mixed-tree-type {
  flex: 0 0 auto;
  color: rgb(100 116 139);
  font-size: 0.75rem;
  font-weight: 650;
}

.jsonforms-antdv-mixed-tree-actions {
  display: flex;
  flex: 0 0 auto;
  gap: 0.25rem;
}

.jsonforms-antdv-mixed-tree-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.35rem;
  min-width: 1.35rem;
  height: 1.35rem;
  min-height: 1.35rem;
  border-color: transparent;
  background: transparent;
  padding: 0;
}

.jsonforms-antdv-mixed-tree-action:hover,
.jsonforms-antdv-mixed-tree-action:focus-visible {
  border-color: #d9d9d9;
  background: rgb(15 23 42 / 0.07);
}

.jsonforms-antdv-mixed-tree-secondary-action {
  opacity: 0;
  visibility: hidden;
  transition:
    opacity 120ms ease,
    visibility 120ms ease;
}

.jsonforms-antdv-mixed-tree-title:hover .jsonforms-antdv-mixed-tree-secondary-action {
  opacity: 1;
  visibility: visible;
}

.jsonforms-antdv-mixed-rename-input {
  min-height: 1.9rem;
}

.jsonforms-antdv-mixed-splitter {
  align-self: stretch;
  width: 6px;
  background:
    linear-gradient(#d9d9d9, #d9d9d9) center / 1px 100% no-repeat;
  cursor: col-resize;
  outline: none;
  touch-action: none;
}

.jsonforms-antdv-mixed-splitter:hover,
.jsonforms-antdv-mixed-splitter:focus-visible {
  background:
    linear-gradient(#1677ff, #1677ff) center / 2px 100% no-repeat,
    rgb(22 119 255 / 0.08);
}

.jsonforms-antdv-mixed-detail-header {
  color: rgb(17 24 39);
  font-weight: 650;
  margin-block-end: 0.75rem;
}

.jsonforms-antdv-mixed-content {
  min-width: 0;
}

.jsonforms-antdv-mixed-inline-content {
  margin-block-start: 0;
}

.jsonforms-antdv-mixed-view-button {
  justify-self: start;
}

@media (max-width: 720px) {
  .jsonforms-antdv-mixed-selector-row-inline,
  .jsonforms-antdv-mixed-tree-layout {
    grid-template-columns: 1fr !important;
  }

  .jsonforms-antdv-mixed-splitter {
    display: none;
  }
}
</style>
