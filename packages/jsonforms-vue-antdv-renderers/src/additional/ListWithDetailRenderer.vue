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
    <CollectionFeedback :control="control" />
    <ArrayPanelBody :panel="panel">
      <Empty
        v-if="collection.dataLength === 0"
        :class="styles.listWithDetail.noData"
        :image="Empty.PRESENTED_IMAGE_SIMPLE"
      />
      <div v-else class="jsonforms-antdv-list-with-detail-wrapper">
        <div class="jsonforms-antdv-list-with-detail-list" role="list">
          <div
            v-for="(_item, index) in collection.items"
            :key="`${control.path}-${collection.dataLength}-${index}`"
            role="listitem"
            :class="[
              styles.listWithDetail.item,
              {
                'jsonforms-antdv-list-with-detail-item-selected': collection.activeIndex === index,
              },
            ]"
          >
            <button
              type="button"
              class="jsonforms-antdv-list-with-detail-select"
              :data-array-item="index"
              :aria-pressed="collection.activeIndex === index"
              @click="collection.select(index)"
            >
              <span class="jsonforms-antdv-list-with-detail-index">{{ index + 1 }}</span>
              <span :class="styles.listWithDetail.itemLabel">{{ childLabelForIndex(index) }}</span>
              <ContainerValidationIndicator
                :element="collection.foundUISchema"
                :path="composePaths(control.path, String(index))"
                kind="item"
              />
            </button>
            <CollectionItemActions
              :collection="model"
              :index="index"
              :classes="styles.listWithDetail"
            />
          </div>
        </div>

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
      </div>
    </ArrayPanelBody>
    <CollectionRemoveDialog :removal="collection.removal" />
  </Card>
</template>

<script setup lang="ts">
import CollectionItemActions from '../components/CollectionItemActions.vue';
import CollectionRemoveDialog from '../components/CollectionRemoveDialog.vue';
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import {
  useArrayItems,
  ArrayPanelBody,
  CollectionFeedback,
  ContainerValidationIndicator,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useArrayPanelState } from '@chobantonov/jsonforms-vue-renderer-common';
import { composePaths, type ControlElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsArrayControl,
  type RendererProps,
} from '@jsonforms/vue';
import { PlusOutlined } from '@ant-design/icons-vue';
import { Button, Card, Empty, Space, theme } from 'ant-design-vue';
import { computed, proxyRefs, ref, type ComponentPublicInstance } from 'vue';
import { useAntdvArrayControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const input = useAntdvArrayControl(
  useJsonFormsArrayControl(props as RendererProps<ControlElement>),
);
const { control, appliedOptions, styles, antdvProps, childLabelForIndex, computedLabel } = input;
const panel = useArrayPanelState(control);
const { token } = theme.useToken();
const listRadius = computed(() => token.value.borderRadius + 'px');
const collectionRoot = ref<ComponentPublicInstance>();
const active = ref<number[]>([]);
const model = useArrayItems(input, 'listWithDetail', active, () => collectionRoot.value?.$el);
const collection = proxyRefs(model);
</script>

<style scoped>
.jsonforms-antdv-list-with-detail-wrapper {
  display: grid;
  grid-template-columns: minmax(15rem, 22rem) minmax(0, 1fr);
  gap: 1rem;
}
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
  min-width: 0;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  text-align: start;
}
.jsonforms-antdv-list-with-detail-index {
  display: inline-grid;
  place-items: center;
  min-width: 1.75rem;
  height: 1.75rem;
  border-radius: 999px;
  background: var(--ant-color-fill-secondary, #f0f0f0);
}
.list-with-detail-item-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.list-with-detail-item-content {
  min-width: 0;
}
@media (max-width: 700px) {
  .jsonforms-antdv-list-with-detail-wrapper {
    grid-template-columns: 1fr;
  }
}
</style>
