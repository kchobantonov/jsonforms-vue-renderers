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
        :clearable="canClear"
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
        :path="selected?.path ?? props.path"
        :renderers="control.renderers"
        :cells="control.cells"
        :enabled="control.enabled"
        :readonly="control.readonly"
      />
    </div>

    <MixedTypeConfirmation
      v-if="needsConfirmation"
      :id="`${control.id}-type-confirmation`"
      @confirm="confirmTypeChange"
      @cancel="cancelTypeChange"
    />

    <Dialog :open="needsDeleteConfirmation" @update:open="!$event && cancelDelete()">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{{ t('confirm.delete.title', 'Delete value?') }}</DialogTitle>
          <DialogDescription>{{
            t('confirm.delete.message', 'Delete the selected value?')
          }}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" @click="cancelDelete">
            {{ t('confirm.decline', 'Cancel') }}
          </Button>
          <Button type="button" variant="destructive" @click="confirmDelete">
            {{ t('confirm.accept', 'Confirm') }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <div v-if="control.errors" class="jsonforms-shadcn-control-error">
      {{ control.errors }}
    </div>

    <Accordion
      v-if="showTreeView"
      type="single"
      :collapsible="collapsible"
      :model-value="expanded ? 'mixed-tree' : undefined"
      @update:model-value="expanded = $event === 'mixed-tree'"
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
            :clearable="canClear"
            :disabled="!control.enabled || control.readonly"
            :invalid="!!control.errors"
            @click.stop
            @change="handleSelectChange"
            @focus="handleFocus"
            @blur="handleBlur"
          />
          <AccordionTrigger
            v-if="collapsible"
            class="jsonforms-shadcn-mixed-tree-panel-trigger"
            :aria-label="expanded ? 'Collapse editor' : 'Expand editor'"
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
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  class="jsonforms-shadcn-mixed-tree-action"
                  :aria-label="primitiveToggleLabel"
                  :aria-pressed="showPrimitivesInTree"
                  :title="primitiveToggleLabel"
                  @click.stop="toggleShowPrimitives"
                >
                  <MixedTreeIcon :name="showPrimitivesInTree ? 'eye' : 'eye-off'" :size="12" />
                </Button>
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
                  :disabled="!row.node.children?.length || !!treeSearch.trim()"
                  :aria-label="`${openedNodeIds.includes(row.node.nodeId) ? 'Collapse' : 'Expand'} ${row.node.title}`"
                  :aria-expanded="
                    row.node.children?.length
                      ? !!treeSearch.trim() || openedNodeIds.includes(row.node.nodeId)
                      : undefined
                  "
                  @click="toggleNodeOpen(row.node)"
                >
                  <MixedTreeIcon
                    v-if="row.node.children?.length"
                    name="chevron-right"
                    :class="{
                      'jsonforms-shadcn-mixed-tree-expander-open':
                        !!treeSearch.trim() || openedNodeIds.includes(row.node.nodeId),
                    }"
                  />
                </Button>
                <Button
                  v-if="renamingNodeId !== row.node.nodeId"
                  type="button"
                  variant="ghost"
                  class="jsonforms-shadcn-mixed-tree-label"
                  @click="selectSegments(row.node.segments)"
                >
                  <JsonTypeIcon
                    class="jsonforms-shadcn-mixed-tree-type"
                    :type="row.node.jsonType"
                  />
                  <span class="jsonforms-shadcn-mixed-tree-label-text">{{ row.node.title }}</span>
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
                content-class="jsonforms-shadcn-mixed-content"
                @navigate="selectSegments"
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
      :collapsible="collapsible"
      :model-value="expanded ? 'mixed-complex' : undefined"
      @update:model-value="expanded = $event === 'mixed-complex'"
    >
      <AccordionItem value="mixed-complex" class="jsonforms-shadcn-mixed-panel">
        <AccordionTrigger v-if="collapsible" class="jsonforms-shadcn-mixed-summary">
          {{ computedLabel }}
        </AccordionTrigger>
        <div v-else class="jsonforms-shadcn-mixed-summary">{{ computedLabel }}</div>
        <AccordionContent>
          <DispatchRenderer
            class="jsonforms-shadcn-mixed-content"
            :schema="schema"
            :uischema="uischema"
            :path="selected?.path ?? props.path"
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
  DispatchRenderer,
  rendererProps,
  useJsonForms,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import {
  JsonTypeIcon,
  MixedTreeDetail,
  MixedTreeIcon,
  MixedTypeConfirmation,
  MixedTypeSelector,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  createMixedRenderInfos,
  mixedTreeDetail,
  toMixedTreeNodeId,
  useMixedFrame,
  useMixedSelection,
  useMixedTree,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { computed, provide } from 'vue';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@jsonforms-vue-shadcn-ui/accordion';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@jsonforms-vue-shadcn-ui/dialog';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@jsonforms-vue-shadcn-ui/resizable';
import { IsDynamicPropertyContext, useShadcnControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const input = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const jsonforms = useJsonForms();
const t = useTranslator();

provide(IsDynamicPropertyContext, true);

const { control, appliedOptions, clearable, computedLabel, handleBlur, handleFocus, handleChange } =
  input;
const { collapsible, expanded, openForTypeChange } = useMixedFrame(control);

const mixedRenderInfos = computed(() =>
  createMixedRenderInfos(
    props.schema,
    control.value.schema,
    control.value.rootSchema,
    control.value.uischema,
    control.value.path,
    jsonforms.uischemas || [],
  ),
);

const {
  valueType,
  selected,
  canClear,
  needsConfirmation,
  selectType,
  confirmTypeChange,
  cancelTypeChange,
} = useMixedSelection({
  control,
  branches: mixedRenderInfos,
  clearable: () => clearable.value,
  formData: () => jsonforms.core?.data,
  handleChange,
  onChange: (type) => {
    activeNodeId.value = toMixedTreeNodeId(control.value.path);
    if (type === 'object' || type === 'array') {
      openForTypeChange();
    }
  },
});

const selectValue = computed(() =>
  selected.value ? String(mixedRenderInfos.value.indexOf(selected.value)) : '',
);
const mixedTypeOptions = computed(() =>
  mixedRenderInfos.value.map((info, index) => ({
    value: String(index),
    label: t.value(info.label, info.label),
  })),
);
const schema = computed(() => selected.value?.schema);
const resolvedSchema = computed(() => selected.value?.resolvedSchema);
const uischema = computed(() => selected.value?.uischema);
const isComplexSelected = computed(
  () => resolvedSchema.value?.type === 'array' || resolvedSchema.value?.type === 'object',
);
const hideDispatch = computed(
  () => resolvedSchema.value?.type === 'null' && control.value.data === null,
);
const {
  activeNodeId,
  cancelDelete,
  cancelRename,
  commitRename,
  confirmDelete,
  deleteNode,
  needsDeleteConfirmation,
  isNestedComplexType,
  navigationContext,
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
  toggleNodeOpen,
  toggleShowPrimitives,
  treeRows,
  treeSearch,
  updateIsolatedNode,
} = useMixedTree({
  control,
  computedLabel,
  resolvedSchema,
  valueType,
  handleChange,
  restrict: () => appliedOptions.value.restrict !== false,
  validator: () => jsonforms.core?.ajv,
  translate: () => t.value,
});
const detail = computed(() => mixedTreeDetail(selectedNode.value, selected.value));
const primitiveToggleLabel = computed(() =>
  showPrimitivesInTree.value
    ? t.value('mixed.hidePrimitives', 'Hide primitive values')
    : t.value('mixed.showPrimitives', 'Show primitive values'),
);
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

function handleSelectChange(value: string) {
  if (value === '') selectType(null);
  else {
    const type = mixedRenderInfos.value[Number(value)]?.label;
    if (type) selectType(type);
  }
}
</script>
