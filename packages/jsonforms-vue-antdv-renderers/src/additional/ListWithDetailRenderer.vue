<template>
  <Card
    v-if="control.visible"
    ref="collectionRoot"
    tabindex="-1"
    :class="styles.listWithDetail.root"
    v-bind="antdvProps('Card')"
  >
    <template #title
      ><span :class="styles.listWithDetail.label">{{ computedLabel }}</span></template
    >
    <template #extra>
      <Space>
        <ArrayPanelToggle :panel="panel" :label="computedLabel" />
        <Button
          type="primary"
          :class="styles.listWithDetail.addButton"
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
      <Empty
        v-if="collection.dataLength === 0"
        :class="styles.listWithDetail.noData"
        :image="Empty.PRESENTED_IMAGE_SIMPLE"
        :description="control.translations.noDataMessage"
      />
      <ListDetailPanes
        v-else
        :item-detail="collection.detailProps"
        :validation-summary="SectionValidationSummary"
        :detail-class="styles.listWithDetail.itemContent"
      >
        <List
          class="jsonforms-antdv-list-with-detail-list"
          size="small"
          :data-source="collection.visibleIndices"
          :row-key="(index: number) => String(index)"
          :split="false"
        >
          <template #renderItem="{ item: index }">
            <ListItem
              :key="index"
              :class="[
                styles.listWithDetail.item,
                {
                  'jsonforms-antdv-list-with-detail-item-selected':
                    collection.activeIndex === index,
                },
              ]"
            >
              <Button
                type="text"
                html-type="button"
                size="small"
                class="jsonforms-antdv-list-with-detail-select"
                :data-array-item="index"
                :aria-pressed="collection.activeIndex === index"
                @click="collection.select(index)"
              >
                <Avatar
                  v-if="!input.appliedOptions.value.hideAvatar"
                  :size="28"
                  data-array-item-avatar
                >
                  {{ index + 1 }}
                </Avatar>
                <ListDetailItemLabel
                  :label="childLabelForIndex(index)"
                  :label-class="styles.listWithDetail.itemLabel"
                  :detail="collection.foundUISchema"
                  :collection-path="control.path"
                  :index="index"
                />
              </Button>
              <CollectionItemActions
                :collection="model"
                :index="index"
                :classes="styles.listWithDetail"
              />
            </ListItem>
          </template>
        </List>
      </ListDetailPanes>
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
  ListDetailPanes,
  useArrayItems,
  ArrayPanelBody,
  ListDetailItemLabel,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  arrayAddButtonProps,
  useArrayPanelState,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsArrayControl, type RendererProps } from '@jsonforms/vue';
import { PlusOutlined } from '@ant-design/icons-vue';
import { Avatar, Button, Card, Empty, List, ListItem, Space, theme } from 'ant-design-vue';
import { computed, proxyRefs, ref, type ComponentPublicInstance } from 'vue';
import { useAntdvArrayControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const input = useAntdvArrayControl(
  useJsonFormsArrayControl(props as RendererProps<ControlElement>),
);
const { control, styles, antdvProps, childLabelForIndex, computedLabel } = input;
const panel = useArrayPanelState(control);
const { token } = theme.useToken();
const listRadius = computed(() => token.value.borderRadius + 'px');
const collectionRoot = ref<ComponentPublicInstance>();
const active = ref<number[]>([]);
const model = useArrayItems(
  { ...input, dispatchSchema: () => props.schema },
  'listWithDetail',
  active,
  () => collectionRoot.value?.$el,
  panel.expand,
);
const collection = proxyRefs(model);
</script>

<style scoped>
.jsonforms-antdv-list-with-detail-list {
  max-height: 24rem;
  overflow: auto;
  border: 1px solid var(--ant-color-border, #d9d9d9);
  border-radius: v-bind(listRadius);
}
.jsonforms-antdv-list-with-detail-item-selected {
  background: var(--ant-color-primary-bg, #e6f4ff);
}
.jsonforms-antdv-list-with-detail-select {
  display: flex;
  flex: 1;
  min-inline-size: 0;
  align-items: center;
  justify-content: flex-start;
  gap: 0.5rem;
  text-align: start;
}
</style>
