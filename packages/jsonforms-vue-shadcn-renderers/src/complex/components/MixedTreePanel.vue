<template>
  <ResizablePanelGroup class="jsonforms-shadcn-mixed-tree-layout" direction="horizontal">
    <ResizablePanel :default-size="25" :min-size="15" :max-size="70">
      <MixedTreeNavigator :mixed="tree" />
    </ResizablePanel>
    <ResizableHandle
      class="jsonforms-shadcn-mixed-splitter"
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
import { MixedTreeDetail, MixedTreeViewport } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { useMixedControl } from '@chobantonov/jsonforms-vue-renderer-common';
import { useTranslator, type useJsonFormsControl } from '@jsonforms/vue';
import { reactive } from 'vue';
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
</script>
