<template>
  <div v-if="control.visible" class="jsonforms-shadcn-mixed">
    <div
      v-if="!showTreeView"
      class="jsonforms-shadcn-mixed-selector-row"
      :class="{ 'jsonforms-shadcn-mixed-selector-row-inline': showPrimitiveInline }"
    >
      <MixedTypeSelector
        :id="`${control.id}-input-selector`"
        field-class="jsonforms-shadcn-mixed-selector-field"
        label-class="jsonforms-shadcn-control-label"
        select-class="jsonforms-shadcn-native-select jsonforms-shadcn-mixed-selector"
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

    <Accordion
      v-if="showTreeView"
      type="single"
      collapsible
      :model-value="treePanelOpen ? 'mixed-tree' : undefined"
      @update:model-value="treePanelOpen = $event === 'mixed-tree'"
    >
      <AccordionItem
        value="mixed-tree"
        class="jsonforms-shadcn-mixed-panel jsonforms-shadcn-mixed-tree-panel"
      >
        <div class="jsonforms-shadcn-mixed-summary jsonforms-shadcn-mixed-tree-summary">
          <MixedTypeSelector
            :id="`${control.id}-tree-input-selector`"
            field-class="jsonforms-shadcn-mixed-selector-field"
            label-class="jsonforms-shadcn-control-label"
            select-class="jsonforms-shadcn-native-select jsonforms-shadcn-mixed-selector"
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
          <AccordionTrigger
            class="jsonforms-shadcn-mixed-tree-panel-trigger"
            :aria-label="treePanelOpen ? 'Collapse editor' : 'Expand editor'"
          />
        </div>
        <AccordionContent>
          <ResizablePanelGroup class="jsonforms-shadcn-mixed-tree-layout" direction="horizontal">
            <ResizablePanel
              :default-size="25"
              :min-size="15"
              :max-size="70"
              class="jsonforms-shadcn-mixed-tree-pane"
            >
              <div class="jsonforms-shadcn-mixed-tree-toolbar">
                <Input
                  v-model="treeSearch"
                  class="jsonforms-shadcn-input jsonforms-shadcn-mixed-tree-search"
                  placeholder="Search tree..."
                />
              </div>
              <div
                v-for="row in treeRows"
                :key="row.node.nodeId"
                class="jsonforms-shadcn-mixed-tree-row"
                :class="{ active: activeNodeId === row.node.nodeId }"
                :style="{ paddingInlineStart: `${row.depth * 1.15}rem` }"
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  class="jsonforms-shadcn-mixed-tree-expander"
                  :disabled="!row.node.children?.length"
                  @click="toggleNodeOpen(row.node)"
                >
                  <MixedTreeIcon
                    v-if="row.node.children?.length"
                    name="chevron-right"
                    :class="{
                      'jsonforms-shadcn-mixed-tree-expander-open': openedNodeIds.includes(
                        row.node.nodeId,
                      ),
                    }"
                  />
                </Button>
                <Button
                  v-if="renamingNodeId !== row.node.nodeId"
                  type="button"
                  variant="ghost"
                  class="jsonforms-shadcn-mixed-tree-label"
                  @click="activeNodeId = row.node.nodeId"
                >
                  <JsonTypeIcon
                    class="jsonforms-shadcn-mixed-tree-type"
                    :type="row.node.jsonType"
                  />
                  <span>{{ row.node.title }}</span>
                </Button>
                <Input
                  v-else
                  v-model="renameValue"
                  class="jsonforms-shadcn-input jsonforms-shadcn-mixed-rename-input"
                  autofocus
                  @keydown.enter="commitRename(row.node)"
                  @keydown.esc="cancelRename"
                  @blur="commitRename(row.node)"
                />
                <div class="jsonforms-shadcn-mixed-tree-actions">
                  <Button
                    v-if="row.node.control.path === control.path"
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    class="jsonforms-shadcn-mixed-tree-action"
                    :aria-label="showPrimitivesInTree ? 'Hide primitives' : 'Show primitives'"
                    :aria-pressed="showPrimitivesInTree"
                    :title="showPrimitivesInTree ? 'Hide primitives' : 'Show primitives'"
                    @click.stop="toggleShowPrimitives"
                  >
                    <MixedTreeIcon :name="showPrimitivesInTree ? 'eye' : 'eye-off'" :size="12" />
                  </Button>
                  <Button
                    v-if="row.node.canRename"
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    class="jsonforms-shadcn-mixed-tree-action jsonforms-shadcn-mixed-tree-secondary-action"
                    aria-label="Rename"
                    title="Rename"
                    @click.stop="startRename(row.node)"
                  >
                    <MixedTreeIcon name="pencil" :size="12" />
                  </Button>
                  <Button
                    v-if="row.node.canDelete"
                    type="button"
                    variant="destructive"
                    size="icon-xs"
                    class="jsonforms-shadcn-mixed-tree-action jsonforms-shadcn-mixed-tree-secondary-action"
                    aria-label="Delete"
                    title="Delete"
                    @click.stop="deleteNode(row.node)"
                  >
                    <MixedTreeIcon name="trash" :size="12" />
                  </Button>
                </div>
              </div>
              <div v-if="renameError" class="jsonforms-shadcn-control-error">
                {{ renameError }}
              </div>
            </ResizablePanel>
            <ResizableHandle class="jsonforms-shadcn-mixed-splitter" />
            <ResizablePanel class="jsonforms-shadcn-mixed-detail-pane">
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
            </ResizablePanel>
          </ResizablePanelGroup>
        </AccordionContent>
      </AccordionItem>
    </Accordion>

    <Button
      v-else-if="isNestedComplexType"
      type="button"
      variant="outline"
      class="jsonforms-shadcn-mixed-view-button"
      :disabled="!navigationContext"
      @click="selectCurrentPath"
    >
      View in tree
    </Button>

    <Accordion
      v-else-if="isComplexSelected && schema && uischema && !hideDispatch"
      type="single"
      collapsible
      :model-value="complexPanelOpen ? 'mixed-complex' : undefined"
      @update:model-value="complexPanelOpen = $event === 'mixed-complex'"
    >
      <AccordionItem value="mixed-complex" class="jsonforms-shadcn-mixed-panel">
        <AccordionTrigger class="jsonforms-shadcn-mixed-summary">
          {{ computedLabel }}
        </AccordionTrigger>
        <AccordionContent>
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
        </AccordionContent>
      </AccordionItem>
    </Accordion>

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
import { createDefaultValue, type ControlElement } from '@jsonforms/core';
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
  JsonTypeIcon,
  MixedTreeIcon,
  MixedTypeSelector,
  schemaSupportsDataType,
  useMixedTree,
  type JsonDataType,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { computed, provide, ref, watch } from 'vue';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@jsonforms-vue-shadcn-ui/accordion';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@jsonforms-vue-shadcn-ui/resizable';
import { IsDynamicPropertyContext, useShadcnControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const path = props.path;
const parentSchema = props.schema;
const input = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const jsonforms = useJsonForms();
const t = useTranslator();

provide(IsDynamicPropertyContext, true);

const { control, appliedOptions, clearable, computedLabel, handleBlur, handleFocus, handleChange } =
  input;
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
  () => resolvedSchema.value?.type === 'array' || resolvedSchema.value?.type === 'object',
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
const displayLabel = computed(() => control.value.label ?? computedLabel.value.replace(/ \*$/, ''));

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
</script>
