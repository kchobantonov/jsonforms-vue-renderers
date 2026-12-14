<template>
  <Card v-if="control.visible" :class="styles.listWithDetail.root" v-bind="antdvProps('Card')">
    <template #title
      ><span :class="styles.listWithDetail.label">{{ computedLabel }}</span></template
    >
    <template #extra>
      <Space>
        <ArrayPanelToggle :panel="panel" :label="computedLabel" />
        <Button
          type="primary"
          :class="styles.listWithDetail.addButton"
          :disabled="addDisabled"
          :aria-label="control.translations.addAriaLabel"
          :title="control.translations.addTooltip"
          v-bind="antdvProps('AddButton')"
          @click="add"
          ><PlusOutlined
        /></Button>
      </Space>
    </template>
    <CollectionFeedback :control="control" />
    <ArrayPanelBody :panel="panel">
      <Empty
        v-if="dataLength === 0"
        :class="styles.listWithDetail.noData"
        :image="Empty.PRESENTED_IMAGE_SIMPLE"
      />
      <div v-else class="jsonforms-antdv-list-with-detail-wrapper">
        <div class="jsonforms-antdv-list-with-detail-list" role="list">
          <div
            v-for="(_item, index) in items"
            :key="`${control.path}-${dataLength}-${index}`"
            role="listitem"
            :class="[
              styles.listWithDetail.item,
              { 'jsonforms-antdv-list-with-detail-item-selected': selectedIndex === index },
            ]"
          >
            <button
              type="button"
              class="jsonforms-antdv-list-with-detail-select"
              :data-array-item="index"
              :aria-pressed="selectedIndex === index"
              @click="select(index)"
            >
              <span class="jsonforms-antdv-list-with-detail-index">{{ index + 1 }}</span>
              <span :class="styles.listWithDetail.itemLabel">{{ childLabelForIndex(index) }}</span>
              <ContainerValidationIndicator
                :element="foundUISchema"
                :path="composePaths(control.path, String(index))"
                kind="item"
              />
            </button>
            <Space size="small">
              <Button
                v-if="appliedOptions.showSortButtons"
                size="small"
                :class="styles.listWithDetail.itemMoveUp"
                :disabled="index === 0 || !isControlEditable(control)"
                :aria-label="control.translations.upAriaLabel"
                :title="control.translations.up"
                @click="moveUp(index)"
                ><UpOutlined
              /></Button>
              <Button
                v-if="appliedOptions.showSortButtons"
                size="small"
                :class="styles.listWithDetail.itemMoveDown"
                :disabled="index === dataLength - 1 || !isControlEditable(control)"
                :aria-label="control.translations.downAriaLabel"
                :title="control.translations.down"
                @click="moveDown(index)"
                ><DownOutlined
              /></Button>
              <Button
                danger
                size="small"
                :class="styles.listWithDetail.itemDelete"
                :disabled="removeDisabled"
                :aria-label="control.translations.removeAriaLabel"
                :title="control.translations.removeTooltip"
                @click="remove(index)"
                ><DeleteOutlined
              /></Button>
            </Space>
          </div>
        </div>

        <div :class="styles.listWithDetail.itemContent">
          <DispatchRenderer
            v-if="selectedIndex !== undefined"
            :schema="itemEditorSchema"
            :uischema="foundUISchema"
            :path="composePaths(control.path, `${selectedIndex}`)"
            :enabled="control.enabled"
            :readonly="control.readonly"
            :renderers="control.renderers"
            :cells="control.cells"
          />
          <strong v-else>{{ control.translations.noSelection }}</strong>
        </div>
      </div>
    </ArrayPanelBody>
  </Card>
</template>

<script setup lang="ts">
import ArrayPanelToggle from '../components/ArrayPanelToggle.vue';
import {
  arrayItemEditorSchema,
  findArrayItemDetail,
  ArrayPanelBody,
  CollectionFeedback,
  ContainerValidationIndicator,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { useArrayPanelState } from '@chobantonov/jsonforms-vue-renderer-common';
import { composePaths, createDefaultValue, type ControlElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsArrayControl,
  type RendererProps,
} from '@jsonforms/vue';
import { DeleteOutlined, DownOutlined, PlusOutlined, UpOutlined } from '@ant-design/icons-vue';
import { Button, Card, Empty, Space } from 'ant-design-vue';
import { computed, ref, watch } from 'vue';
import { isControlEditable, useAntdvArrayControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const input = useAntdvArrayControl(
  useJsonFormsArrayControl(props as RendererProps<ControlElement>),
);
const { control, appliedOptions, styles, antdvProps, childLabelForIndex, computedLabel } = input;
const panel = useArrayPanelState(control);
const items = computed(() => (Array.isArray(control.value.data) ? control.value.data : []));
const dataLength = computed(() => items.value.length);
const selectedIndex = ref<number>();
watch(dataLength, (length) => {
  if (selectedIndex.value !== undefined && selectedIndex.value >= length) {
    selectedIndex.value = undefined;
  }
});
const itemEditorSchema = computed(() => arrayItemEditorSchema(control.value.schema));
const foundUISchema = computed(() => findArrayItemDetail(control.value));
const addDisabled = computed(
  () =>
    !isControlEditable(control.value) ||
    (appliedOptions.value.restrict &&
      control.value.arraySchema?.maxItems !== undefined &&
      dataLength.value >= control.value.arraySchema.maxItems),
);
const removeDisabled = computed(
  () =>
    !isControlEditable(control.value) ||
    (appliedOptions.value.restrict &&
      control.value.arraySchema?.minItems !== undefined &&
      dataLength.value <= control.value.arraySchema.minItems),
);
const select = (index: number) => {
  selectedIndex.value = index;
};
const add = () =>
  input.addItem(
    control.value.path,
    createDefaultValue(control.value.schema, control.value.rootSchema),
  )();
const remove = (index: number) => input.removeItems?.(control.value.path, [index])();
const moveUp = (index: number) => input.moveUp?.(control.value.path, index)();
const moveDown = (index: number) => input.moveDown?.(control.value.path, index)();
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
  border-radius: 6px;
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
