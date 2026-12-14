<template>
  <Card v-if="control.visible" :class="styles.arrayList.root" v-bind="antdvProps('Card')">
    <template #title><span :class="styles.arrayList.title">{{ computedLabel }}</span></template>
    <template #extra>
      <Space>
        <ArrayPanelToggle :panel="panel" :label="computedLabel" />
        <Button
          type="primary"
          :class="styles.arrayList.addButton"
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
      <Collapse
        v-if="dataLength > 0"
        v-model:active-key="expandedItems"
        :class="styles.arrayList.container"
        v-bind="antdvProps('Collapse')"
      >
        <CollapsePanel
          v-for="(_item, index) in items"
          :key="`${index}`"
          :class="styles.arrayList.item"
        >
          <template #header>
            <div :class="styles.arrayList.itemHeader" :data-array-item="index">
              <span class="jsonforms-antdv-array-index">{{ index + 1 }}</span>
              <span :class="styles.arrayList.itemLabel">{{ childLabelForIndex(index) }}</span>
              <ContainerValidationIndicator
                :element="foundUISchema"
                :path="composePaths(control.path, String(index))"
                kind="item"
              />
            </div>
          </template>
          <template #extra>
            <Space size="small" @click.stop>
              <Button
                v-if="appliedOptions.showSortButtons"
                size="small"
                :class="styles.arrayList.itemMoveUp"
                :disabled="index === 0 || !isControlEditable(control)"
                :aria-label="control.translations.upAriaLabel"
                :title="control.translations.up"
                @click="moveUp(index)"
                ><UpOutlined
              /></Button>
              <Button
                v-if="appliedOptions.showSortButtons"
                size="small"
                :class="styles.arrayList.itemMoveDown"
                :disabled="index === dataLength - 1 || !isControlEditable(control)"
                :aria-label="control.translations.downAriaLabel"
                :title="control.translations.down"
                @click="moveDown(index)"
                ><DownOutlined
              /></Button>
              <Button
                danger
                size="small"
                :class="styles.arrayList.itemDelete"
                :disabled="removeDisabled"
                :aria-label="control.translations.removeAriaLabel"
                :title="control.translations.removeTooltip"
                @click="remove(index)"
                ><DeleteOutlined
              /></Button>
            </Space>
          </template>
          <div :class="styles.arrayList.itemContent">
            <DispatchRenderer
              :schema="itemEditorSchema"
              :uischema="foundUISchema"
              :path="composePaths(control.path, `${index}`)"
              :enabled="control.enabled"
              :readonly="control.readonly"
              :renderers="control.renderers"
              :cells="control.cells"
            />
          </div>
        </CollapsePanel>
      </Collapse>
      <Empty v-else :class="styles.arrayList.noData" :image="Empty.PRESENTED_IMAGE_SIMPLE" />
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
import { Button, Card, Collapse, CollapsePanel, Empty, Space } from 'ant-design-vue';
import { computed, ref } from 'vue';
import { isControlEditable, useAntdvArrayControl } from '../util';

const props = defineProps(rendererProps<ControlElement>());
const input = useAntdvArrayControl(
  useJsonFormsArrayControl(props as RendererProps<ControlElement>),
);
const { control, appliedOptions, styles, antdvProps, childLabelForIndex, computedLabel } = input;
const panel = useArrayPanelState(control);
const items = computed(() => (Array.isArray(control.value.data) ? control.value.data : []));
const dataLength = computed(() => items.value.length);
const expandedItems = ref<string[]>(
  (panel.initial.value ?? appliedOptions.value.initCollapsed) || dataLength.value === 0
    ? []
    : ['0'],
);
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
const add = () => {
  const newIndex = dataLength.value;
  input.addItem(
    control.value.path,
    createDefaultValue(control.value.schema, control.value.rootSchema),
  )();
  if (!appliedOptions.value.collapseNewItems) expandedItems.value = [`${newIndex}`];
};
const remove = (index: number) => input.removeItems?.(control.value.path, [index])();
const moveUp = (index: number) => input.moveUp?.(control.value.path, index)();
const moveDown = (index: number) => input.moveDown?.(control.value.path, index)();
</script>

<style scoped>
.array-list-item-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}
.array-list-item-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.jsonforms-antdv-array-index {
  display: inline-grid;
  place-items: center;
  min-width: 1.75rem;
  height: 1.75rem;
  border-radius: 999px;
  background: var(--ant-color-fill-secondary, #f0f0f0);
}
.array-list-item-content {
  padding-block: 0.5rem;
}
</style>
