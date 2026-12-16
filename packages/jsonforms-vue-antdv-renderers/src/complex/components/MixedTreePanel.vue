<template>
  <MixedTreeSplitPane
    class="jsonforms-antdv-mixed-tree-layout"
    :initial-width="25"
    :tree-pane-id="treePaneId"
  >
    <template #tree>
      <MixedTreeNavigator :id="treePaneId" :mixed="mixed" />
    </template>
    <template #detail>
      <MixedTreeViewport pane="detail" class="jsonforms-antdv-mixed-detail-pane">
        <MixedTreeBreadcrumbs :items="breadcrumbs" @navigate="selectSegments" />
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
          content-class="jsonforms-antdv-mixed-content"
          @navigate="selectSegments"
        >
          <template #type-selector="{ selector }">
            <MixedTypeSelect v-bind="selector" compact />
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
import type { useMixedControl } from '@chobantonov/jsonforms-vue-renderer-common';
import type { useJsonFormsControl } from '@jsonforms/vue';
import { theme } from 'ant-design-vue';
import { useId } from 'vue';
import MixedTreeBreadcrumbs from './MixedTreeBreadcrumbs.vue';
import MixedTreeNavigator from './MixedTreeNavigator.vue';
import MixedTypeSelect from './MixedTypeSelect.vue';
import { IsDynamicPropertyContext } from '../../util';

const { mixed } = defineProps<{
  mixed: ReturnType<typeof useMixedControl>;
  control: ReturnType<typeof useJsonFormsControl>['control']['value'];
}>();
const { breadcrumbs, detail, selectedNode, selectSegments, updateIsolatedNode } = mixed;
const treePaneId = useId();
const { token } = theme.useToken();
</script>

<style scoped>
.jsonforms-antdv-mixed-tree-layout {
  min-height: 18rem;
  min-width: 0;
}

:deep(.jsonforms-antdv-mixed-tree-pane),
.jsonforms-antdv-mixed-detail-pane {
  min-width: 0;
  border: 1px solid v-bind('token.colorBorderSecondary');
  border-radius: v-bind('token.borderRadiusLG + "px"');
  background: v-bind('token.colorBgContainer');
  padding: 0.75rem;
}

.jsonforms-antdv-mixed-tree-layout :deep(.mixed-tree-splitter) {
  align-self: stretch;
  width: 6px;
  background: linear-gradient(v-bind('token.colorBorder'), v-bind('token.colorBorder')) center / 1px
    100% no-repeat;
}

.jsonforms-antdv-mixed-tree-layout :deep(.mixed-tree-splitter):hover,
.jsonforms-antdv-mixed-tree-layout :deep(.mixed-tree-splitter):focus-visible {
  background:
    linear-gradient(v-bind('token.colorPrimary'), v-bind('token.colorPrimary')) center / 2px 100%
      no-repeat,
    rgb(22 119 255 / 0.08);
}

@media (max-width: 720px) {
  .jsonforms-antdv-mixed-tree-layout {
    --mixed-tree-columns: minmax(0, 1fr);
  }

  .jsonforms-antdv-mixed-tree-layout :deep(.mixed-tree-splitter) {
    display: none;
  }
}
</style>
