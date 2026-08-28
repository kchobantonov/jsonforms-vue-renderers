<template>
  <div v-if="control.visible" class="jsonforms-primevue-mixed">
    <div
      v-if="!showTreeView"
      class="jsonforms-primevue-mixed-selector-row"
      :class="{
        'jsonforms-primevue-mixed-selector-row-inline': showPrimitiveInline,
      }"
    >
      <MixedTypeSelector
        :id="`${control.id}-input-selector`"
        field-class="jsonforms-primevue-mixed-selector-field"
        label-class="jsonforms-primevue-control-label"
        select-class="jsonforms-primevue-native-select jsonforms-primevue-mixed-selector"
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
        class="jsonforms-primevue-mixed-content jsonforms-primevue-mixed-inline-content"
        :schema="schema"
        :uischema="uischema"
        :path="path"
        :renderers="control.renderers"
        :cells="control.cells"
        :enabled="control.enabled"
        :readonly="control.readonly"
      />
    </div>

    <div v-if="control.errors" class="jsonforms-primevue-control-error">
      {{ control.errors }}
    </div>

    <details
      v-if="showTreeView"
      class="jsonforms-primevue-mixed-panel jsonforms-primevue-mixed-tree-panel"
      :open="treePanelOpen"
      @toggle="handleTreePanelToggle"
    >
      <summary
        class="jsonforms-primevue-mixed-summary jsonforms-primevue-mixed-tree-summary"
      >
        <MixedTypeSelector
          :id="`${control.id}-tree-input-selector`"
          field-class="jsonforms-primevue-mixed-selector-field"
          label-class="jsonforms-primevue-control-label"
          select-class="jsonforms-primevue-native-select jsonforms-primevue-mixed-selector"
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
        class="jsonforms-primevue-mixed-tree-layout"
        :style="splitterStyle"
      >
        <div class="jsonforms-primevue-mixed-tree-pane">
          <div class="jsonforms-primevue-mixed-tree-toolbar">
            <input
              v-model="treeSearch"
              class="jsonforms-primevue-input jsonforms-primevue-mixed-tree-search"
              placeholder="Search tree..."
            />
          </div>
          <div
            v-for="row in treeRows"
            :key="row.node.nodeId"
            class="jsonforms-primevue-mixed-tree-row"
            :class="{ active: activeNodeId === row.node.nodeId }"
            :style="{ paddingInlineStart: `${row.depth * 1.15}rem` }"
          >
            <button
              type="button"
              class="jsonforms-primevue-mixed-tree-expander"
              :disabled="!row.node.children?.length"
              @click="toggleNodeOpen(row.node)"
            >
              <i
                v-if="row.node.children?.length"
                class="pi pi-chevron-right"
                :class="{
                  'jsonforms-primevue-mixed-tree-expander-open':
                    openedNodeIds.includes(row.node.nodeId),
                }"
              />
            </button>
            <button
              v-if="renamingNodeId !== row.node.nodeId"
              type="button"
              class="jsonforms-primevue-mixed-tree-label"
              @click="activeNodeId = row.node.nodeId"
            >
              <JsonTypeIcon
                class="jsonforms-primevue-mixed-tree-type"
                :type="row.node.jsonType"
              />
              <span>{{ row.node.title }}</span>
            </button>
            <input
              v-else
              v-model="renameValue"
              class="jsonforms-primevue-input jsonforms-primevue-mixed-rename-input"
              autofocus
              @keydown.enter="commitRename(row.node)"
              @keydown.esc="cancelRename"
              @blur="commitRename(row.node)"
            />
            <div class="jsonforms-primevue-mixed-tree-actions">
              <button
                v-if="row.node.control.path === control.path"
                type="button"
                class="jsonforms-primevue-button jsonforms-primevue-mixed-tree-action"
                :aria-label="
                  showPrimitivesInTree ? 'Hide primitives' : 'Show primitives'
                "
                :aria-pressed="showPrimitivesInTree"
                :title="
                  showPrimitivesInTree ? 'Hide primitives' : 'Show primitives'
                "
                @click.stop="toggleShowPrimitives"
              >
                <i
                  :class="
                    showPrimitivesInTree ? 'pi pi-eye' : 'pi pi-eye-slash'
                  "
                />
              </button>
              <button
                v-if="row.node.canRename"
                type="button"
                class="jsonforms-primevue-button jsonforms-primevue-mixed-tree-action jsonforms-primevue-mixed-tree-secondary-action"
                aria-label="Rename"
                title="Rename"
                @click.stop="startRename(row.node)"
              >
                <i class="pi pi-pencil" />
              </button>
              <button
                v-if="row.node.canDelete"
                type="button"
                class="jsonforms-primevue-button jsonforms-primevue-button-danger jsonforms-primevue-mixed-tree-action jsonforms-primevue-mixed-tree-secondary-action"
                aria-label="Delete"
                title="Delete"
                @click.stop="deleteNode(row.node)"
              >
                <i class="pi pi-trash" />
              </button>
            </div>
          </div>
          <div v-if="renameError" class="jsonforms-primevue-control-error">
            {{ renameError }}
          </div>
        </div>
        <div
          class="jsonforms-primevue-mixed-splitter"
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
        <div class="jsonforms-primevue-mixed-detail-pane">
          <DispatchRenderer
            v-if="selectedNode"
            class="jsonforms-primevue-mixed-content"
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

    <button
      v-else-if="isNestedComplexType"
      type="button"
      class="jsonforms-primevue-button jsonforms-primevue-mixed-view-button"
      :disabled="!navigationContext"
      @click="selectCurrentPath"
    >
      View in tree
    </button>

    <details
      v-else-if="isComplexSelected && schema && uischema && !hideDispatch"
      class="jsonforms-primevue-mixed-panel"
      :open="complexPanelOpen"
      @toggle="handleComplexPanelToggle"
    >
      <summary class="jsonforms-primevue-mixed-summary">
        {{ computedLabel }}
      </summary>
      <DispatchRenderer
        class="jsonforms-primevue-mixed-content"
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
      class="jsonforms-primevue-mixed-content"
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
import { createDefaultValue, type ControlElement } from '@jsonforms/core';
import JsonTypeIcon from './JsonTypeIcon.vue';
import MixedTypeSelector from './MixedTypeSelector.vue';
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
  getJsonDataType,
  schemaSupportsDataType,
  useMixedTree,
  type JsonDataType,
} from './mixed';
import { computed, onBeforeUnmount, provide, ref, watch } from 'vue';
import { usePrimeVueControl, IsDynamicPropertyContext } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const path = props.path;
const parentSchema = props.schema;
const input = usePrimeVueControl(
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
  toggleNodeOpen,
  toggleShowPrimitives,
  treeRows,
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
    nextIndex === undefined
      ? undefined
      : mixedRenderInfos.value[nextIndex]?.resolvedSchema.type;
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

const splitterRoot = ref<HTMLElement | null>(null);
const treePanePercent = ref(25);
const splitterStyle = computed(() => ({
  gridTemplateColumns: `${treePanePercent.value}% 6px minmax(0, 1fr)`,
}));

const setTreePanePercentFromClientX = (clientX: number) => {
  const rect = splitterRoot.value?.getBoundingClientRect();
  if (!rect || rect.width === 0) return;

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
  treePanePercent.value = Math.min(
    70,
    Math.max(15, treePanePercent.value + amount),
  );
};

onBeforeUnmount(stopSplitterDrag);
</script>

<style scoped>
.jsonforms-primevue-mixed {
  display: grid;
  gap: 0.4rem;
  margin-block: 0.75rem;
  min-width: 0;
}

.jsonforms-primevue-mixed-selector-row {
  display: grid;
  gap: 0.35rem;
  min-width: 0;
}

.jsonforms-primevue-mixed-selector-row-inline {
  align-items: start;
  gap: 1rem;
  grid-template-columns: minmax(10rem, 18rem) minmax(0, 1fr);
}

.jsonforms-primevue-mixed-selector-field {
  display: grid;
  gap: 0.35rem;
  min-width: 0;
}

.jsonforms-primevue-control-label {
  color: rgb(31 41 55);
  font-size: 0.92rem;
  font-weight: 650;
}

.jsonforms-primevue-control-label[data-required='true']::after {
  content: ' *';
  color: #dc2626;
}

.jsonforms-primevue-input,
.jsonforms-primevue-native-select {
  width: 100%;
  min-height: 2.35rem;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: #ffffff;
  color: rgb(17 24 39);
  font: inherit;
  padding: 0.45rem 0.65rem;
}

.jsonforms-primevue-mixed-selector,
.jsonforms-primevue-mixed-selector {
  max-width: 18rem;
}

.jsonforms-primevue-control-error {
  color: #dc2626;
  font-size: 0.82rem;
}

.jsonforms-primevue-button {
  min-height: 2.25rem;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: #ffffff;
  color: rgb(17 24 39);
  cursor: pointer;
  font: inherit;
  padding: 0.4rem 0.75rem;
}

.jsonforms-primevue-button-danger {
  border-color: #dc2626;
  color: #dc2626;
}

.jsonforms-primevue-button:disabled,
.jsonforms-primevue-input:disabled,
.jsonforms-primevue-native-select:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.jsonforms-primevue-mixed-panel,
.jsonforms-primevue-mixed-tree-toolbar {
  display: grid;
  gap: 0.75rem;
  min-width: 0;
}

.jsonforms-primevue-mixed-tree-toolbar {
  display: block;
  margin-block-end: 0.75rem;
}

.jsonforms-primevue-mixed-tree-search {
  width: 100%;
  max-width: none;
}

.jsonforms-primevue-mixed-tree-panel {
  display: block;
  overflow: hidden;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
}

.jsonforms-primevue-mixed-tree-summary {
  padding: 0.75rem;
}

.jsonforms-primevue-mixed-tree-panel[open]
  > .jsonforms-primevue-mixed-tree-summary {
  border-block-end: 1px solid #cbd5e1;
}

.jsonforms-primevue-mixed-tree-panel > .jsonforms-primevue-mixed-tree-layout {
  padding: 0.75rem;
}

.jsonforms-primevue-mixed-summary {
  color: rgb(100 116 139);
  cursor: pointer;
  font-size: 0.82rem;
  font-weight: 650;
}

.jsonforms-primevue-mixed-tree-layout {
  display: grid;
  grid-template-columns: 25% 6px minmax(0, 1fr);
  min-height: 18rem;
  min-width: 0;
}

.jsonforms-primevue-mixed-tree-pane,
.jsonforms-primevue-mixed-detail-pane {
  min-width: 0;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #ffffff;
  padding: 0.75rem;
}

.jsonforms-primevue-mixed-tree-pane {
  overflow: auto;
}

.jsonforms-primevue-mixed-tree-row {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 2rem;
  border-radius: 6px;
  padding: 0.15rem 0.25rem;
}

.jsonforms-primevue-mixed-tree-row.active {
  background: rgb(16 185 129 / 0.12);
}

.jsonforms-primevue-mixed-tree-expander {
  flex: 0 0 1.4rem;
  width: 1.4rem;
  height: 1.4rem;
  border: 0;
  background: transparent;
  color: rgb(100 116 139);
  cursor: pointer;
}

.jsonforms-primevue-mixed-tree-expander > i {
  transition: transform 120ms ease;
}

.jsonforms-primevue-mixed-tree-expander-open {
  transform: rotate(90deg);
}

.jsonforms-primevue-mixed-tree-expander:disabled {
  cursor: default;
  opacity: 0.35;
}

.jsonforms-primevue-mixed-tree-label {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 0.4rem;
  min-width: 0;
  border: 0;
  background: transparent;
  color: rgb(17 24 39);
  cursor: pointer;
  font: inherit;
  padding: 0;
  text-align: start;
}

.jsonforms-primevue-mixed-tree-type {
  flex: 0 0 auto;
  color: rgb(100 116 139);
  font-size: 0.75rem;
  font-weight: 650;
}

.jsonforms-primevue-mixed-tree-actions {
  display: flex;
  flex: 0 0 auto;
  gap: 0.25rem;
}

.jsonforms-primevue-mixed-tree-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.35rem;
  min-width: 1.35rem;
  min-height: 1.35rem;
  border-color: transparent;
  background: transparent;
  padding: 0;
}

.jsonforms-primevue-mixed-tree-action > i {
  font-size: 0.75rem;
}

.jsonforms-primevue-mixed-tree-action:hover,
.jsonforms-primevue-mixed-tree-action:focus-visible {
  border-color: #cbd5e1;
  background: rgb(15 23 42 / 0.07);
}

.jsonforms-primevue-mixed-tree-secondary-action {
  opacity: 0;
  visibility: hidden;
  transition:
    opacity 120ms ease,
    visibility 120ms ease;
}

.jsonforms-primevue-mixed-tree-row:hover
  .jsonforms-primevue-mixed-tree-secondary-action {
  opacity: 1;
  visibility: visible;
}

.jsonforms-primevue-mixed-rename-input {
  min-height: 1.9rem;
}

.jsonforms-primevue-mixed-splitter {
  align-self: stretch;
  width: 6px;
  background: linear-gradient(#cbd5e1, #cbd5e1) center / 1px 100% no-repeat;
  cursor: col-resize;
  outline: none;
  touch-action: none;
}

.jsonforms-primevue-mixed-splitter:hover,
.jsonforms-primevue-mixed-splitter:focus-visible {
  background:
    linear-gradient(#10b981, #10b981) center / 2px 100% no-repeat,
    rgb(16 185 129 / 0.08);
}

.jsonforms-primevue-mixed-content {
  min-width: 0;
}

.jsonforms-primevue-mixed-inline-content {
  margin-block-start: 0;
}

.jsonforms-primevue-mixed-view-button {
  justify-self: start;
}

@media (max-width: 720px) {
  .jsonforms-primevue-mixed-selector-row-inline,
  .jsonforms-primevue-mixed-tree-layout {
    grid-template-columns: 1fr !important;
  }

  .jsonforms-primevue-mixed-splitter {
    display: none;
  }
}
</style>
