<template>
  <div v-if="control.visible" class="jsonforms-antdv-mixed">
    <div class="jsonforms-antdv-mixed-selector-row">
      <label
        class="jsonforms-antdv-control-label"
        :data-required="control.required && !appliedOptions.hideRequiredAsterisk"
        :for="`${control.id}-input-selector`"
      >
        {{ computedLabel }}
      </label>
      <select
        :id="`${control.id}-input-selector`"
        class="jsonforms-antdv-native-select jsonforms-antdv-mixed-selector"
        :disabled="!control.enabled || control.readonly"
        :aria-invalid="control.errors ? 'true' : undefined"
        :value="selectValue"
        @change="handleSelectChange(($event.target as HTMLSelectElement).value)"
        @focus="handleFocus"
        @blur="handleBlur"
      >
        <option v-if="clearable" value=""></option>
        <option
          v-for="info in mixedRenderInfos"
          :key="info.index"
          :value="`${info.index}`"
        >
          {{ t(info.label, info.label) }}
        </option>
      </select>
    </div>

    <div v-if="control.errors" class="jsonforms-antdv-control-error">
      {{ control.errors }}
    </div>

    <template v-if="showTreeView">
      <div class="jsonforms-antdv-mixed-tree-toolbar">
        <input
          v-model="treeSearch"
          class="jsonforms-antdv-input jsonforms-antdv-mixed-tree-search"
          placeholder="Search"
        />
        <button
          type="button"
          class="jsonforms-antdv-button"
          @click="toggleShowPrimitives"
        >
          {{ showPrimitivesInTree ? 'Hide primitives' : 'Show primitives' }}
        </button>
      </div>
      <div class="jsonforms-antdv-mixed-tree-layout">
        <div class="jsonforms-antdv-mixed-tree-pane">
          <div
            v-for="row in treeRows"
            :key="row.node.nodeId"
            class="jsonforms-antdv-mixed-tree-row"
            :class="{ active: activeNodeId === row.node.nodeId }"
            :style="{ paddingInlineStart: `${row.depth * 1.15}rem` }"
          >
            <button
              type="button"
              class="jsonforms-antdv-mixed-tree-expander"
              :disabled="!(row.node.children?.length)"
              @click="toggleNodeOpen(row.node)"
            >
              {{
                row.node.children?.length
                  ? openedNodeIds.includes(row.node.nodeId)
                    ? '-'
                    : '+'
                  : ''
              }}
            </button>
            <button
              v-if="renamingNodeId !== row.node.nodeId"
              type="button"
              class="jsonforms-antdv-mixed-tree-label"
              @click="activeNodeId = row.node.nodeId"
            >
              <span class="jsonforms-antdv-mixed-tree-type">
                {{ row.node.jsonType }}
              </span>
              <span>{{ row.node.title }}</span>
            </button>
            <input
              v-else
              v-model="renameValue"
              class="jsonforms-antdv-input jsonforms-antdv-mixed-rename-input"
              autofocus
              @keydown.enter="commitRename(row.node)"
              @keydown.esc="cancelRename"
              @blur="commitRename(row.node)"
            />
            <div class="jsonforms-antdv-mixed-tree-actions">
              <button
                v-if="row.node.canRename"
                type="button"
                class="jsonforms-antdv-button jsonforms-antdv-mixed-tree-action"
                @click="startRename(row.node)"
              >
                Rename
              </button>
              <button
                v-if="row.node.canDelete"
                type="button"
                class="jsonforms-antdv-button jsonforms-antdv-button-danger jsonforms-antdv-mixed-tree-action"
                @click="deleteNode(row.node)"
              >
                Delete
              </button>
            </div>
          </div>
          <div v-if="renameError" class="jsonforms-antdv-control-error">
            {{ renameError }}
          </div>
        </div>
        <div class="jsonforms-antdv-mixed-detail-pane">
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
    </template>

    <button
      v-else-if="isNestedComplexType"
      type="button"
      class="jsonforms-antdv-button jsonforms-antdv-mixed-view-button"
      :disabled="!navigationContext"
      @click="selectCurrentPath"
    >
      View in tree
    </button>

    <details
      v-else-if="isComplexSelected && schema && uischema && !hideDispatch"
      class="jsonforms-antdv-mixed-panel"
      open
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
      v-else-if="schema && uischema && !hideDispatch"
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
  getJsonDataType,
  schemaSupportsDataType,
  useMixedTree,
  type JsonDataType,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { computed, provide, ref, watch } from 'vue';
import { IsDynamicPropertyContext, useAntdvControl } from '../util';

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

.jsonforms-antdv-mixed-selector,
.jsonforms-antdv-mixed-tree-search {
  max-width: 18rem;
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
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.jsonforms-antdv-mixed-summary {
  color: rgb(100 116 139);
  cursor: pointer;
  font-size: 0.82rem;
  font-weight: 650;
}

.jsonforms-antdv-mixed-tree-layout {
  display: grid;
  gap: 1rem;
  grid-template-columns: minmax(12rem, 0.35fr) minmax(0, 1fr);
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

.jsonforms-antdv-mixed-tree-row {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 2rem;
  border-radius: 6px;
  padding: 0.15rem 0.25rem;
}

.jsonforms-antdv-mixed-tree-row.active {
  background: rgb(22 119 255 / 0.12);
}

.jsonforms-antdv-mixed-tree-expander {
  flex: 0 0 1.4rem;
  width: 1.4rem;
  height: 1.4rem;
  border: 0;
  background: transparent;
  color: rgb(100 116 139);
  cursor: pointer;
}

.jsonforms-antdv-mixed-tree-expander:disabled {
  cursor: default;
  opacity: 0.35;
}

.jsonforms-antdv-mixed-tree-label {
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
  min-height: 1.75rem;
  padding: 0.15rem 0.45rem;
}

.jsonforms-antdv-mixed-rename-input {
  min-height: 1.9rem;
}

.jsonforms-antdv-mixed-content {
  min-width: 0;
}

.jsonforms-antdv-mixed-view-button {
  justify-self: start;
}

@media (max-width: 720px) {
  .jsonforms-antdv-mixed-tree-layout {
    grid-template-columns: 1fr;
  }
}
</style>
