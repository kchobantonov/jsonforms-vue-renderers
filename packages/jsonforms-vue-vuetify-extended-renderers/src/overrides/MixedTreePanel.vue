<template>
  <div ref="workspace" class="jsonforms-vuetify-mixed-workspace">
    <VSplitPanePair
      :label="t('mixed.resize', 'Resize tree pane')"
      :initial-size="28"
      :min-size="15"
      :max-size="70"
      :stacked="stacked"
    >
      <MixedTreeViewport pane="tree" class="jsonforms-vuetify-mixed-tree-pane">
        <MixedTreeNavigator :tree="tree" />
      </MixedTreeViewport>
      <template #details>
        <MixedTreeViewport
          pane="detail"
          class="jsonforms-vuetify-mixed-detail-pane"
          :class="{ 'mt-2': stacked }"
        >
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
    </VSplitPanePair>
  </div>
</template>

<script setup lang="ts">
import {
  MixedTreeDetail,
  MixedTreeViewport,
  usePaneStacking,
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
import { IsDynamicPropertyContext } from '@jsonforms/vue-vuetify';
import { useTranslator } from '@jsonforms/vue';
import { useTemplateRef } from 'vue';
import VSplitPanePair from '../components/VSplitPanePair.vue';
import MixedTreeBreadcrumbs from './MixedTreeBreadcrumbs.vue';
import MixedTreeNavigator from './MixedTreeNavigator.vue';
import MixedTypeSelect from './MixedTypeSelect.vue';

const props = defineProps<{
  tree: ReturnType<typeof useMixedTree>;
  detail?: MixedTreeNodeControl;
  rootValue: unknown;
  rootSchema: JsonSchema;
  renderers: JsonFormsRendererRegistryEntry[];
  cells: JsonFormsCellRendererRegistryEntry[];
}>();
const { breadcrumbs, selectSegments, selectedNode, updateIsolatedNode } = props.tree;
const t = useTranslator();
const workspace = useTemplateRef<HTMLElement>('workspace');
const stacked = usePaneStacking(workspace, (width, element) => {
  const rootFontSize = parseFloat(getComputedStyle(element.ownerDocument.documentElement).fontSize);
  return width <= 38 * rootFontSize;
});
</script>

<style scoped>
.jsonforms-vuetify-mixed-workspace {
  min-inline-size: 0;
}
</style>
