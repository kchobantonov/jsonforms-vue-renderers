<template>
  <div v-if="control.visible" :class="styles.arrayList.root">
    <Space :class="styles.arrayList.toolbar" style="width: 100%; justify-content: space-between">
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
    <div class="jsonforms-antdv-array-table-wrap">
      <table class="jsonforms-antdv-array-table" v-bind="antdvProps('Table')">
        <thead v-if="control.schema.type === 'object'">
          <tr>
            <th v-for="propName in validColumnProps" :key="propName">
              {{ title(propName) }}
              <span v-if="isRequired(propName)" class="jsonforms-antdv-array-required">*</span>
            </th>
            <th v-if="control.enabled" class="jsonforms-antdv-array-actions-column"></th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(_item, index) in control.data ?? []"
            :key="control.path + '-' + index"
            :class="styles.arrayList.item"
          >
            <td
              v-for="propName in validColumnProps"
              :key="control.path + '-' + index + '-' + propName"
            >
              <DispatchCell v-bind="arrayDispatchProps(input.control, propName, index)" />
            </td>
            <td v-if="control.enabled" class="jsonforms-antdv-array-actions-column">
              <Space size="small">
                <Button
                  v-if="appliedOptions.showSortButtons"
                  size="small"
                  :disabled="index === 0"
                  aria-label="Move up"
                  title="Move up"
                  @click="moveUp(index)"
                  ><UpOutlined
                /></Button>
                <Button
                  v-if="appliedOptions.showSortButtons"
                  size="small"
                  :disabled="index === dataLength - 1"
                  aria-label="Move down"
                  title="Move down"
                  @click="moveDown(index)"
                  ><DownOutlined
                /></Button>
                <Button
                  danger
                  size="small"
                  :disabled="!canRemove"
                  :aria-label="`Remove item ${index + 1}`"
                  :title="`Remove item ${index + 1}`"
                  v-bind="antdvProps('RemoveButton')"
                  @click="remove(index)"
                  ><DeleteOutlined
                /></Button>
              </Space>
            </td>
          </tr>
          <tr v-if="dataLength === 0">
            <td :colspan="validColumnProps.length + (control.enabled ? 1 : 0)">
              <Empty :class="styles.arrayList.noData" :image="Empty.PRESENTED_IMAGE_SIMPLE" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { createDefaultValue, type ControlElement } from '@jsonforms/core';
import {
  DispatchCell,
  rendererProps,
  useJsonFormsArrayControl,
  type RendererProps,
} from '@jsonforms/vue';
import { Button, Empty, Space } from 'ant-design-vue';
import { DeleteOutlined, DownOutlined, PlusOutlined, UpOutlined } from '@ant-design/icons-vue';
import startCase from 'lodash/startCase';
import { computed } from 'vue';
import { isControlEditable, useAntdvProps, useControlAppliedOptions } from '../util';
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
    return Object.keys(schema.properties);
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
const moveUp = (index: number) => input.moveUp?.(control.value.path, index)();
const moveDown = (index: number) => input.moveDown?.(control.value.path, index)();
const title = (propName: string) =>
  control.value.schema.properties?.[propName]?.title ?? startCase(propName);
const isRequired = (propName: string) =>
  !!propName && control.value.schema.required?.includes(propName);
</script>

<style scoped>
.jsonforms-antdv-array-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--ant-color-border, #d9d9d9);
  border-radius: 6px;
}
.jsonforms-antdv-array-table {
  width: 100%;
  border-collapse: collapse;
}
.jsonforms-antdv-array-table th,
.jsonforms-antdv-array-table td {
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid var(--ant-color-border-secondary, #f0f0f0);
  text-align: start;
  vertical-align: middle;
}
.jsonforms-antdv-array-table th {
  font-size: 0.82rem;
  font-weight: 600;
}
.jsonforms-antdv-array-table tbody tr:last-child td {
  border-bottom: 0;
}
.jsonforms-antdv-array-actions-column {
  width: 1%;
  white-space: nowrap;
  text-align: center !important;
}
.jsonforms-antdv-array-required {
  color: var(--ant-color-error, #ff4d4f);
}
</style>
