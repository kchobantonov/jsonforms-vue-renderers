<template>
  <div v-if="control.visible" class="jsonforms-shadcn-mixed">
    <div
      class="jsonforms-shadcn-mixed-selector-row"
      :class="{ 'jsonforms-shadcn-mixed-selector-row-inline': showPrimitiveInline }"
    >
      <div class="jsonforms-shadcn-mixed-selector-field">
        <label
          class="jsonforms-shadcn-control-label"
          :data-required="control.required && !appliedOptions.hideRequiredAsterisk"
          :for="`${control.id}-input-selector`"
        >
          {{ displayLabel }}
        </label>
        <select
          :id="`${control.id}-input-selector`"
          class="jsonforms-shadcn-native-select jsonforms-shadcn-mixed-selector"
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

      <DispatchRenderer
        v-if="showPrimitiveInline && schema && uischema"
        class="jsonforms-shadcn-mixed-content jsonforms-shadcn-mixed-inline-content"
        :schema="schema"
        :uischema="uischema"
        :path="path"
        :renderers="control.renderers"
        :cells="control.cells"
        :enabled="control.enabled"
        :readonly="control.readonly"
      />
    </div>

    <div v-if="control.errors" class="jsonforms-shadcn-control-error">
      {{ control.errors }}
    </div>

    <template v-if="showTreeView">
      <div class="jsonforms-shadcn-mixed-tree-toolbar">
        <input
          v-model="treeSearch"
          class="jsonforms-shadcn-input jsonforms-shadcn-mixed-tree-search"
          placeholder="Search"
        />
        <button
          type="button"
          class="jsonforms-shadcn-button"
          @click="toggleShowPrimitives"
        >
          {{ showPrimitivesInTree ? 'Hide primitives' : 'Show primitives' }}
        </button>
      </div>
      <div class="jsonforms-shadcn-mixed-tree-layout">
        <div class="jsonforms-shadcn-mixed-tree-pane">
          <div
            v-for="row in treeRows"
            :key="row.node.nodeId"
            class="jsonforms-shadcn-mixed-tree-row"
            :class="{ active: activeNodeId === row.node.nodeId }"
            :style="{ paddingInlineStart: `${row.depth * 1.15}rem` }"
          >
            <button
              type="button"
              class="jsonforms-shadcn-mixed-tree-expander"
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
              class="jsonforms-shadcn-mixed-tree-label"
              @click="activeNodeId = row.node.nodeId"
            >
              <span class="jsonforms-shadcn-mixed-tree-type">
                {{ row.node.jsonType }}
              </span>
              <span>{{ row.node.title }}</span>
            </button>
            <input
              v-else
              v-model="renameValue"
              class="jsonforms-shadcn-input jsonforms-shadcn-mixed-rename-input"
              autofocus
              @keydown.enter="commitRename(row.node)"
              @keydown.esc="cancelRename"
              @blur="commitRename(row.node)"
            />
            <div class="jsonforms-shadcn-mixed-tree-actions">
              <button
                v-if="row.node.canRename"
                type="button"
                class="jsonforms-shadcn-button jsonforms-shadcn-mixed-tree-action"
                @click="startRename(row.node)"
              >
                Rename
              </button>
              <button
                v-if="row.node.canDelete"
                type="button"
                class="jsonforms-shadcn-button jsonforms-shadcn-button-danger jsonforms-shadcn-mixed-tree-action"
                @click="deleteNode(row.node)"
              >
                Delete
              </button>
            </div>
          </div>
          <div v-if="renameError" class="jsonforms-shadcn-control-error">
            {{ renameError }}
          </div>
        </div>
        <div class="jsonforms-shadcn-mixed-detail-pane">
          <DispatchRenderer
            v-if="selectedNode"
            class="jsonforms-shadcn-mixed-content"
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
      class="jsonforms-shadcn-button jsonforms-shadcn-mixed-view-button"
      :disabled="!navigationContext"
      @click="selectCurrentPath"
    >
      View in tree
    </button>

    <details
      v-else-if="isComplexSelected && schema && uischema && !hideDispatch"
      class="jsonforms-shadcn-mixed-panel"
      open
    >
      <summary class="jsonforms-shadcn-mixed-summary">{{ computedLabel }}</summary>
      <DispatchRenderer
        class="jsonforms-shadcn-mixed-content"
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
      class="jsonforms-shadcn-mixed-content"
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
import { IsDynamicPropertyContext, useShadcnControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const path = props.path;
const parentSchema = props.schema;
const input = useShadcnControl(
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
