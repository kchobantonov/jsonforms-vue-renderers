<template>
  <Card
    v-if="control.visible"
    ref="collectionRoot"
    tabindex="-1"
    :class="styles.arrayList.root"
    v-bind="antdvProps('Card')"
  >
    <template #title><span :class="styles.arrayList.title">{{ computedLabel }}</span></template>
    <template #extra>
      <Space>
        <ArrayPanelToggle :panel="panel" :label="computedLabel" />
        <Button
          type="primary"
          :class="styles.arrayList.addButton"
          v-bind="
            arrayAddButtonProps(
              control.translations,
              collection.addDisabled,
              antdvProps('AddButton'),
            )
          "
          @click="collection.add"
          ><PlusOutlined
        /></Button>
      </Space>
    </template>
    <ArrayCollectionFeedback :control="control" :reveal="collection.revealFirstError" />
    <ArrayPanelBody :panel="panel">
      <Collapse
        v-if="collection.dataLength > 0"
        v-model:active-key="expandedItems"
        accordion
        :class="styles.arrayList.container"
        v-bind="antdvProps('Collapse')"
      >
        <CollapsePanel
          v-for="index in collection.visibleIndices"
          :key="`${index}`"
          :class="styles.arrayList.item"
        >
          <template #header>
            <div :class="styles.arrayList.itemHeader" :data-array-item="index">
              <Avatar v-if="!appliedOptions.hideAvatar" :size="28" data-array-item-avatar>
                {{ index + 1 }}
              </Avatar>
              <Typography.Text :class="styles.arrayList.itemLabel" ellipsis style="min-width: 0">
                {{ childLabelForIndex(index) }}
              </Typography.Text>
              <ContainerValidationIndicator
                :element="collection.foundUISchema"
                :path="composePaths(control.path, String(index))"
                kind="item"
              />
            </div>
          </template>
          <template #extra>
            <CollectionItemActions
              :collection="model"
              :index="index"
              :classes="styles.arrayList"
              @click.stop
            />
          </template>
          <div :class="styles.arrayList.itemContent" data-array-item-content>
            <ListItemDetail
              :control="control"
              :schema="collection.itemEditorSchema"
              :layout="collection.foundUISchema"
              :index="index"
              :validation-summary="SectionValidationSummary"
            />
          </div>
        </CollapsePanel>
      </Collapse>
      <Empty
        v-else
        :class="styles.arrayList.noData"
        :image="Empty.PRESENTED_IMAGE_SIMPLE"
        :description="control.translations.noDataMessage"
      />
      <CollectionPager
        v-bind="collection.pagerProps"
        @page="collection.goToPage"
        @size="collection.changePageSize"
        @issue="collection.revealIssue"
      />
    </ArrayPanelBody>
    <CollectionRemoveDialog :removal="collection.removal" />
  </Card>
</template>

<script setup lang="ts">
import SectionValidationSummary from '../components/SectionValidationSummary.vue';
import ArrayCollectionFeedback from '../components/ArrayCollectionFeedback.vue';
import CollectionItemActions from '../components/CollectionItemActions.vue';
import CollectionRemoveDialog from '../components/CollectionRemoveDialog.vue';
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import CollectionPager from '../components/CollectionPager.vue';
import {
  ListItemDetail,
  useArrayItems,
  ArrayPanelBody,
  ContainerValidationIndicator,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  arrayAddButtonProps,
  useArrayPanelState,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { composePaths, type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsArrayControl, type RendererProps } from '@jsonforms/vue';
import { PlusOutlined } from '@ant-design/icons-vue';
import {
  Avatar,
  Button,
  Card,
  Collapse,
  CollapsePanel,
  Empty,
  Space,
  Typography,
} from 'ant-design-vue';
import { computed, proxyRefs, ref, type ComponentPublicInstance } from 'vue';
import { useAntdvArrayControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const input = useAntdvArrayControl(
  useJsonFormsArrayControl(props as RendererProps<ControlElement>),
);
const { control, appliedOptions, styles, antdvProps, childLabelForIndex, computedLabel } = input;
const panel = useArrayPanelState(control);
const collectionRoot = ref<ComponentPublicInstance>();
const active = ref<number[]>(
  (panel.initial.value ?? appliedOptions.value.initCollapsed) || !control.value.data?.length
    ? []
    : [0],
);
const expandedItems = computed({
  get: () => active.value.map(String),
  set: (value: string | number | (string | number)[] | undefined) => {
    const key = Array.isArray(value) ? value[0] : value;
    model.activeKey.value = key;
  },
});
const model = useArrayItems(
  { ...input, dispatchSchema: () => props.schema },
  'arrayLayout',
  active,
  () => collectionRoot.value?.$el,
  panel.expand,
);
const collection = proxyRefs(model);
</script>

<style scoped>
[data-array-item] {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}
[data-array-item-content] {
  padding-block: 0.5rem;
}
</style>
