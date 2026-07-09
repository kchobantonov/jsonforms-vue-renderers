<template>
  <div v-if="control.visible" :class="styles.arrayList.root">
    <Space
      :class="styles.arrayList.toolbar"
      style="width: 100%; justify-content: space-between"
    >
      <strong :class="styles.arrayList.title">{{ control.label }}</strong>
      <Button
        type="primary"
        :class="styles.arrayList.addButton"
        :disabled="!canAdd"
        aria-label="Add item"
        title="Add item"
        v-bind="antdvProps('AddButton')"
        @click="add"
      >
        <PlusOutlined />
      </Button>
    </Space>
    <Empty
      v-if="dataLength === 0"
      :class="styles.arrayList.noData"
      :image="Empty.PRESENTED_IMAGE_SIMPLE"
    />
    <Card
      v-for="(_item, index) in control.data ?? []"
      v-else
      :key="control.path + '-' + index"
      size="small"
      :class="styles.arrayList.item"
      :title="(control.label ?? 'Item') + ' ' + (index + 1)"
      v-bind="antdvProps('Card')"
    >
      <template #extra>
        <Button
          danger
          size="small"
          :disabled="!canRemove"
          aria-label="Remove item"
          title="Remove item"
          v-bind="antdvProps('RemoveButton')"
          @click="remove(index)"
        >
          <DeleteOutlined />
        </Button>
      </template>
      <div
        v-for="propName in validColumnProps"
        :key="control.path + '-' + index + '-' + propName"
        :class="styles.arrayList.itemContent"
      >
        <div v-if="propName" :class="styles.arrayList.itemLabel">
          {{ control.schema.properties?.[propName]?.title ?? startCase(propName) }}
        </div>
        <DispatchRenderer v-bind="arrayDispatchProps(input.control, propName, index)" />
      </div>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { createDefaultValue, type ControlElement } from '@jsonforms/core';
import {
  DispatchRenderer,
  rendererProps,
  useJsonFormsArrayControl,
  type RendererProps,
} from '@jsonforms/vue';
import { Button, Card, Empty, Space } from 'ant-design-vue';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons-vue';
import startCase from 'lodash/startCase';
import { computed } from 'vue';
import {
  isControlEditable,
  useAntdvProps,
  useControlAppliedOptions,
} from '../util';
import { useStyles } from '../styles';
import { arrayDispatchProps } from './common';

const props = defineProps(rendererProps<ControlElement>());
const input = useJsonFormsArrayControl(props as RendererProps<ControlElement>);
const appliedOptions = useControlAppliedOptions(input);
const styles = useStyles(input.control.value.uischema);
const antdvProps = useAntdvProps(appliedOptions);
const control = computed(() => input.control.value);
const dataLength = computed(() => control.value.data?.length ?? 0);
const validColumnProps = computed(() => {
  const schema = control.value.schema;
  if (schema.type === 'object' && typeof schema.properties === 'object') {
    return Object.keys(schema.properties).filter(
      (prop) => schema.properties![prop].type !== 'array',
    );
  }
  return [''];
});
const canAdd = computed(
  () =>
    isControlEditable(control.value) &&
    (!appliedOptions.value.restrict ||
      control.value.arraySchema?.maxItems === undefined ||
      dataLength.value < control.value.arraySchema.maxItems),
);
const canRemove = computed(
  () =>
    isControlEditable(control.value) &&
    (!appliedOptions.value.restrict ||
      control.value.arraySchema?.minItems === undefined ||
      dataLength.value > control.value.arraySchema.minItems),
);

const add = () => {
  input.addItem(
    control.value.path,
    createDefaultValue(control.value.schema, control.value.rootSchema),
  )();
};
const remove = (index: number) => {
  input.removeItems?.(control.value.path, [index])();
};
</script>
