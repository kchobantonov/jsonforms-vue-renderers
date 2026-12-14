<template>
  <div v-if="control.visible" ref="mixedRoot" class="jsonforms-shadcn-mixed">
    <div
      v-if="!mixed.showStructuredPanel"
      class="jsonforms-shadcn-mixed-selector-row"
      :class="{ 'jsonforms-shadcn-mixed-selector-row-inline': mixed.showPrimitiveInline }"
    >
      <MixedTypeSelect
        :id="`${control.id}-input-selector`"
        class="jsonforms-shadcn-mixed-selector-field"
        :label="mixed.displayLabel"
        :value="mixed.selectValue"
        :items="mixed.mixedTypeOptions"
        :required="control.required && !appliedOptions.hideRequiredAsterisk"
        :clearable="mixed.canClear"
        :disabled="!control.enabled || control.readonly"
        :invalid="!!control.errors"
        @change="mixed.handleSelectChange"
        @focus="handleFocus"
        @blur="handleBlur"
      />

      <DispatchRenderer
        v-if="mixed.showPrimitiveInline && mixed.schema && mixed.uischema"
        class="jsonforms-shadcn-mixed-content jsonforms-shadcn-mixed-inline-content"
        :schema="mixed.schema"
        :uischema="mixed.uischema"
        :path="mixed.selected?.path ?? props.path"
        :renderers="control.renderers"
        :cells="control.cells"
        :enabled="control.enabled"
        :readonly="control.readonly"
      />
    </div>

    <MixedTypeConfirmation
      v-if="mixed.needsConfirmation"
      :id="`${control.id}-type-confirmation`"
      @confirm="mixed.confirmTypeChange"
      @cancel="mixed.cancelTypeChange"
    />

    <Dialog :open="mixed.needsDeleteConfirmation" @update:open="!$event && mixed.cancelDelete()">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{{ t('confirm.delete.title', 'Delete value?') }}</DialogTitle>
          <DialogDescription>{{
            t('confirm.delete.message', 'Delete the selected value?')
          }}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" @click="mixed.cancelDelete">
            {{ t('confirm.decline', 'Cancel') }}
          </Button>
          <Button type="button" variant="destructive" @click="mixed.confirmDelete">
            {{ t('confirm.accept', 'Confirm') }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <div v-if="control.errors" class="jsonforms-shadcn-control-error">
      {{ control.errors }}
    </div>

    <Accordion
      v-if="mixed.showStructuredPanel"
      type="single"
      :collapsible="mixed.collapsible"
      :model-value="mixed.expanded ? 'mixed-tree' : undefined"
      @update:model-value="mixed.expanded = $event === 'mixed-tree'"
    >
      <AccordionItem
        value="mixed-tree"
        :class="[
          'jsonforms-shadcn-mixed-panel',
          { 'jsonforms-shadcn-mixed-tree-panel': mixed.showTreeView },
        ]"
      >
        <div class="jsonforms-shadcn-mixed-summary jsonforms-shadcn-mixed-tree-summary">
          <MixedTypeSelect
            :id="`${control.id}${mixed.showTreeView ? '-tree' : ''}-input-selector`"
            class="jsonforms-shadcn-mixed-selector-field jsonforms-shadcn-mixed-selector"
            structured
            :label="mixed.displayLabel"
            :value="mixed.selectValue"
            :items="mixed.mixedTypeOptions"
            :required="control.required && !appliedOptions.hideRequiredAsterisk"
            :clearable="mixed.canClear"
            :disabled="!control.enabled || control.readonly"
            :invalid="!!control.errors"
            @click.stop
            @change="mixed.handleSelectChange"
            @focus="handleFocus"
            @blur="handleBlur"
          />
          <AccordionTrigger
            v-if="mixed.collapsible"
            class="jsonforms-shadcn-mixed-tree-panel-trigger"
            :aria-label="mixed.expanded ? 'Collapse editor' : 'Expand editor'"
          />
        </div>
        <AccordionContent>
          <ResizablePanelGroup
            v-if="mixed.showTreeView"
            class="jsonforms-shadcn-mixed-tree-layout"
            direction="horizontal"
          >
            <ResizablePanel
              :default-size="25"
              :min-size="15"
              :max-size="70"
              class="jsonforms-shadcn-mixed-tree-pane"
            >
              <div class="jsonforms-shadcn-mixed-tree-toolbar">
                <Input
                  v-model="mixed.treeSearch"
                  class="jsonforms-shadcn-input jsonforms-shadcn-mixed-tree-search"
                  placeholder="Search tree..."
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  class="jsonforms-shadcn-mixed-tree-action"
                  :aria-label="mixed.primitiveToggleLabel"
                  :aria-pressed="mixed.showPrimitivesInTree"
                  :title="mixed.primitiveToggleLabel"
                  @click.stop="mixed.toggleShowPrimitives"
                >
                  <MixedTreeIcon
                    :name="mixed.showPrimitivesInTree ? 'eye' : 'eye-off'"
                    :size="12"
                  />
                </Button>
              </div>
              <MixedTreeRow
                v-for="row in mixed.treeRows"
                :key="row.node.nodeId"
                v-model:rename-value="mixed.renameValue"
                :node="row.node"
                :depth="row.depth"
                :active="mixed.activeNodeId === row.node.nodeId"
                :opened="mixed.openedNodeIds.includes(row.node.nodeId)"
                :filter-active="!!mixed.treeSearch.trim()"
                :renaming="mixed.renamingNodeId === row.node.nodeId"
                @toggle="mixed.toggleNodeOpen(row.node)"
                @select="mixed.selectSegments(row.node.segments)"
                @start-rename="mixed.startRename(row.node)"
                @commit-rename="mixed.commitRename(row.node)"
                @cancel-rename="mixed.cancelRename"
                @delete="mixed.deleteNode(row.node)"
              />
              <div v-if="mixed.renameError" class="jsonforms-shadcn-control-error">
                {{ mixed.renameError }}
              </div>
            </ResizablePanel>
            <ResizableHandle class="jsonforms-shadcn-mixed-splitter" />
            <ResizablePanel class="jsonforms-shadcn-mixed-detail-pane">
              <MixedTreeDetail
                v-if="mixed.selectedNode && mixed.detail"
                :key="mixed.selectedNode.nodeId"
                :node="mixed.selectedNode"
                :detail="mixed.detail"
                :root-value="control.data"
                :root-schema="control.rootSchema"
                :renderers="control.renderers"
                :cells="control.cells"
                :update-node="mixed.updateIsolatedNode"
                :dynamic-property-context="IsDynamicPropertyContext"
                content-class="jsonforms-shadcn-mixed-content"
                @navigate="mixed.selectSegments"
              />
            </ResizablePanel>
          </ResizablePanelGroup>
          <DispatchRenderer
            v-else-if="mixed.schema && mixed.uischema"
            class="jsonforms-shadcn-mixed-content"
            :schema="mixed.schema"
            :uischema="mixed.uischema"
            :path="mixed.selected?.path ?? props.path"
            :renderers="control.renderers"
            :cells="control.cells"
            :enabled="control.enabled"
            :readonly="control.readonly"
          />
        </AccordionContent>
      </AccordionItem>
    </Accordion>

    <Button
      v-else-if="mixed.isNestedComplexType"
      type="button"
      variant="outline"
      class="jsonforms-shadcn-mixed-view-button"
      :disabled="!mixed.navigationContext"
      @click="mixed.selectCurrentPath"
    >
      View in tree
    </Button>

    <DispatchRenderer
      v-else-if="
        !mixed.showPrimitiveInline && mixed.schema && mixed.uischema && !mixed.hideDispatch
      "
      class="jsonforms-shadcn-mixed-content"
      :schema="mixed.schema"
      :uischema="mixed.uischema"
      :path="mixed.selected?.path ?? props.path"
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
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import {
  MixedTreeDetail,
  MixedTreeIcon,
  MixedTypeConfirmation,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useMixedControl } from '@chobantonov/jsonforms-vue-renderer-common';
import { computed, reactive, useTemplateRef, provide } from 'vue';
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
import MixedTreeRow from './components/MixedTreeRow.vue';
import MixedTypeSelect from './components/MixedTypeSelect.vue';
import { IsDynamicPropertyContext, useShadcnControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const input = useShadcnControl(useJsonFormsControl(props as RendererProps<ControlElement>));
const mixedRoot = useTemplateRef<HTMLElement>('mixedRoot');
const t = useTranslator();

provide(IsDynamicPropertyContext, true);

const { control, appliedOptions, clearable, computedLabel, handleBlur, handleFocus, handleChange } =
  input;
const mixed = reactive(
  useMixedControl({
    control,
    computedLabel,
    handleChange,
    mixedRoot,
    schema: () => props.schema,
    clearable: () => clearable.value,
    restrict: () => appliedOptions.value.restrict !== false,
  }),
);
</script>
