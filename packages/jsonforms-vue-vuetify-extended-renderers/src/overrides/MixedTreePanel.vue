<template>
  <MixedTreeSplitPane class="jsonforms-vuetify-mixed-workspace" :initial-width="28">
    <template #tree>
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
    </template>
    <template #detail>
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
    </template>
  </MixedTreeSplitPane>
</template>

<script setup lang="ts">
import {
  MixedTreeDetail,
  MixedTreeSplitPane,
  MixedTreeViewport,
} from '@chobantonov/jsonforms-vue-extended-renderers';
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
</script>

<style scoped>
.jsonforms-vuetify-mixed-workspace {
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

.jsonforms-vuetify-mixed-workspace :deep(.mixed-tree-splitter) {
  border-radius: 3px;
  background: rgba(var(--v-theme-on-surface), 0.12);
}

.jsonforms-vuetify-mixed-workspace :deep(.mixed-tree-splitter):focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
}

@container (max-width: 38rem) {
  .jsonforms-vuetify-mixed-workspace {
    --mixed-tree-columns: minmax(0, 1fr);
  }
  .jsonforms-vuetify-mixed-workspace :deep(.mixed-tree-splitter) {
    display: none;
  }
}
</style>
