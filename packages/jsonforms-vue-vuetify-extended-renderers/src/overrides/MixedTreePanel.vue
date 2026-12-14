<template>
  <div
    ref="workspace"
    class="jsonforms-vuetify-mixed-workspace"
    :style="{ '--mixed-tree-width': `${treeWidth}%` }"
  >
    <MixedTreeViewport pane="tree" class="jsonforms-vuetify-mixed-tree-pane">
      <div class="jsonforms-vuetify-mixed-toolbar">
        <VTextField
          v-model="treeSearch"
          :placeholder="t('mixed.search', 'Search tree...')"
          :aria-label="t('mixed.search', 'Search tree...')"
          density="compact"
          hide-details
        />
      </div>
      <ul class="jsonforms-vuetify-mixed-rows">
        <MixedTreeRow
          v-for="{ node, depth } in treeRows"
          :key="node.nodeId"
          :node="node"
          :depth="depth"
          :tree="tree"
        />
      </ul>
    </MixedTreeViewport>
    <div
      class="jsonforms-vuetify-mixed-splitter"
      role="separator"
      tabindex="0"
      :aria-label="t('mixed.resize', 'Resize tree pane')"
      aria-orientation="vertical"
      aria-valuemin="15"
      aria-valuemax="70"
      :aria-valuenow="Math.round(treeWidth)"
      @pointerdown="startResize"
      @pointermove="resize"
      @keydown.left.prevent="nudge(-5)"
      @keydown.right.prevent="nudge(5)"
    />
    <MixedTreeViewport pane="detail" class="jsonforms-vuetify-mixed-detail-pane">
      <MixedTreeBreadcrumbs :items="breadcrumbs" @navigate="selectSegments" />
      <MixedTreeDetail
        v-if="selectedNode && detail"
        :key="selectedNode.nodeId"
        :node="selectedNode"
        :detail="detail"
        :root-value="rootValue"
        :root-schema="rootSchema"
        :renderers="renderers"
        :cells="cells"
        :update-node="updateIsolatedNode"
        :dynamic-property-context="IsDynamicPropertyContext"
        @navigate="selectSegments"
      >
        <template #type-selector="{ selector }">
          <MixedTypeSelect
            :id="selector.id"
            :items="selector.items"
            :label="selector.label"
            :disabled="selector.disabled"
            compact
            :model-value="selector.value"
            item-title="label"
            :nested="false"
            density="compact"
            hide-details
          />
        </template>
      </MixedTreeDetail>
    </MixedTreeViewport>
  </div>
</template>

<script setup lang="ts">
import { MixedTreeDetail, MixedTreeViewport } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  type MixedTreeNodeControl,
  type useMixedTree,
} from '@chobantonov/jsonforms-vue-renderer-common';
import type {
  JsonFormsCellRendererRegistryEntry,
  JsonFormsRendererRegistryEntry,
  JsonSchema,
} from '@jsonforms/core';
import { useTranslator } from '@jsonforms/vue';
import { IsDynamicPropertyContext } from '@jsonforms/vue-vuetify';
import { ref } from 'vue';
import { VTextField } from 'vuetify/components';
import MixedTreeBreadcrumbs from './MixedTreeBreadcrumbs.vue';
import MixedTreeRow from './MixedTreeRow.vue';
import MixedTypeSelect from './MixedTypeSelect.vue';

const props = defineProps<{
  tree: ReturnType<typeof useMixedTree>;
  detail?: MixedTreeNodeControl;
  rootValue: unknown;
  rootSchema: JsonSchema;
  renderers: JsonFormsRendererRegistryEntry[];
  cells: JsonFormsCellRendererRegistryEntry[];
}>();
const t = useTranslator();
const { breadcrumbs, selectSegments, selectedNode, treeRows, treeSearch, updateIsolatedNode } =
  props.tree;

const workspace = ref<HTMLElement>();
const treeWidth = ref(28);
const setWidth = (width: number) => {
  treeWidth.value = Math.min(70, Math.max(15, width));
};
const nudge = (amount: number) => setWidth(treeWidth.value + amount);
function resize(event: PointerEvent) {
  const rect = workspace.value?.getBoundingClientRect();
  if (!rect?.width || !(event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId))
    return;
  const local = (event.clientX - rect.left) / rect.width;
  setWidth(100 * (workspace.value?.matches(':dir(rtl)') ? 1 - local : local));
}
function startResize(event: PointerEvent) {
  if (event.button !== 0) return;
  event.preventDefault();
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  resize(event);
}
</script>

<style scoped>
.jsonforms-vuetify-mixed-workspace {
  display: grid;
  grid-template-columns: minmax(0, var(--mixed-tree-width)) 6px minmax(0, 1fr);
  gap: 0.5rem;
}

.jsonforms-vuetify-mixed-workspace[hidden] {
  display: none;
}

.jsonforms-vuetify-mixed-tree-pane,
.jsonforms-vuetify-mixed-detail-pane {
  min-width: 0;
}

.jsonforms-vuetify-mixed-toolbar {
  display: flex;
  align-items: center;
}

.jsonforms-vuetify-mixed-rows {
  list-style: none;
  margin: 0;
  padding: 0.25rem 0;
}

.jsonforms-vuetify-mixed-splitter {
  border-radius: 3px;
  cursor: col-resize;
  background: rgba(var(--v-theme-on-surface), 0.12);
  touch-action: none;
}

.jsonforms-vuetify-mixed-splitter:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
}

@container (max-width: 38rem) {
  .jsonforms-vuetify-mixed-workspace {
    grid-template-columns: minmax(0, 1fr);
  }
  .jsonforms-vuetify-mixed-splitter {
    display: none;
  }
}
</style>
