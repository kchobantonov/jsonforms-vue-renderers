<template>
  <ResizablePanelGroup
    ref="splitter"
    class="jsonforms-shadcn-mixed-tree-layout"
    :direction="stacked ? 'vertical' : 'horizontal'"
    :data-stacked="stacked || undefined"
    :style="stacked ? { display: 'grid', height: 'auto' } : undefined"
  >
    <ResizablePanel :default-size="25" :min-size="15" :max-size="70">
      <MixedTreeNavigator :mixed="tree" />
    </ResizablePanel>
    <ResizableHandle
      v-show="!stacked"
      class="jsonforms-shadcn-mixed-splitter"
      :disabled="stacked"
      :aria-label="t('mixed.resize', 'Resize tree pane')"
    />
    <ResizablePanel>
      <MixedTreeViewport pane="detail" class="jsonforms-shadcn-mixed-detail-pane">
        <MixedTreeBreadcrumbs :items="mixed.breadcrumbs" @navigate="mixed.selectSegments" />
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
        >
          <template #type-selector="{ selector }">
            <MixedTypeSelect v-bind="selector" compact />
          </template>
        </MixedTreeDetail>
      </MixedTreeViewport>
    </ResizablePanel>
  </ResizablePanelGroup>
</template>

<script setup lang="ts">
import {
  MixedTreeDetail,
  MixedTreeViewport,
  usePaneStacking,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import type { useMixedControl } from '@chobantonov/jsonforms-vue-renderer-common';
import { useTranslator, type useJsonFormsControl } from '@jsonforms/vue';
import { computed, reactive, useTemplateRef } from 'vue';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@jsonforms-vue-shadcn-ui/resizable';
import MixedTreeBreadcrumbs from './MixedTreeBreadcrumbs.vue';
import MixedTreeNavigator from './MixedTreeNavigator.vue';
import MixedTypeSelect from './MixedTypeSelect.vue';
import { IsDynamicPropertyContext } from '../../util';

const { tree } = defineProps<{
  tree: ReturnType<typeof useMixedControl>;
  control: ReturnType<typeof useJsonFormsControl>['control']['value'];
}>();
const mixed = reactive(tree);
const t = useTranslator();
const splitter = useTemplateRef<InstanceType<typeof ResizablePanelGroup>>('splitter');
const frame = computed(() => {
  const root = splitter.value?.$el as HTMLElement | undefined;
  return root?.closest<HTMLElement>('.jsonforms-shadcn-mixed-tree-panel') ?? root;
});
const stacked = usePaneStacking(frame, (width, element) => {
  const rootFontSize = parseFloat(getComputedStyle(element.ownerDocument.documentElement).fontSize);
  return width <= 38 * rootFontSize;
});
</script>
