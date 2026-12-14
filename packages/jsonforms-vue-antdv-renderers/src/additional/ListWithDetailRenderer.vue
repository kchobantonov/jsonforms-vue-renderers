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
          :disabled="collection.addDisabled"
          :aria-label="control.translations.addAriaLabel"
          :title="control.translations.addTooltip"
          v-bind="antdvProps('AddButton')"
          @click="collection.add"
          ><PlusOutlined
        /></Button>
      </Space>
    </template>
    <CollectionFeedback :control="control" :reveal="collection.revealFirstError">
      <template #reveal="{ label, reveal }">
        <Button type="link" html-type="button" @click="reveal">{{ label }}</Button>
      </template>
    </CollectionFeedback>
    <ArrayPanelBody :panel="panel">
      <Empty
        v-if="collection.dataLength === 0"
        :class="styles.listWithDetail.noData"
        :image="Empty.PRESENTED_IMAGE_SIMPLE"
      />
      <ListDetailPanes v-else>
        <div class="jsonforms-antdv-list-with-detail-list" role="list">
          <div
            v-for="index in collection.visibleIndices"
            :key="`${control.path}-${collection.dataLength}-${index}`"
            role="listitem"
            :class="[
              styles.listWithDetail.item,
              {
                'jsonforms-antdv-list-with-detail-item-selected': collection.activeIndex === index,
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
              <span :class="styles.listWithDetail.itemLabel">{{ childLabelForIndex(index) }}</span>
              <ContainerValidationIndicator
                :element="collection.foundUISchema"
                :path="composePaths(control.path, String(index))"
                kind="item"
              />
            </Button>
            <CollectionItemActions
              :collection="model"
              :index="index"
              :classes="styles.listWithDetail"
            />
          </div>
        </div>
        <template #details>
          <div :class="styles.listWithDetail.itemContent">
            <DispatchRenderer
              v-if="collection.activeIndex !== undefined"
              :schema="collection.itemEditorSchema"
              :uischema="collection.foundUISchema"
              :path="composePaths(control.path, `${collection.activeIndex}`)"
              :enabled="control.enabled"
              :readonly="control.readonly"
              :renderers="control.renderers"
              :cells="control.cells"
            />
            <strong v-else>{{ control.translations.noSelection }}</strong>
          </div>
        </template>
      </ListDetailPanes>
      <ArrayItemPager :model="model" />
    </ArrayPanelBody>
    <CollectionRemoveDialog :removal="collection.removal" />
  </Card>
</template>

<script setup lang="ts">
import CollectionItemActions from '../components/CollectionItemActions.vue';
import CollectionRemoveDialog from '../components/CollectionRemoveDialog.vue';
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import ArrayItemPager from '../components/ArrayItemPager.vue';
import {
  ExtendedDispatchRenderer as DispatchRenderer,
  ListDetailPanes,
  useArrayItems,
  ArrayPanelBody,
  CollectionFeedback,
  ContainerValidationIndicator,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useArrayPanelState } from '@chobantonov/jsonforms-vue-renderer-common';
import { composePaths, type ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsArrayControl, type RendererProps } from '@jsonforms/vue';
import { PlusOutlined } from '@ant-design/icons-vue';
import { Avatar, Button, Card, Empty, Space, theme } from 'ant-design-vue';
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
  input,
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
.list-with-detail-item {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem;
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
.list-with-detail-item-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.list-with-detail-item-content {
  min-width: 0;
}
</style>
