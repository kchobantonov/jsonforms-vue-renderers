<template>
  <div v-if="control.visible" :class="styles.arrayList.root">
    <div :class="styles.arrayList.toolbar">
      <strong :class="styles.arrayList.title">{{ control.label }}</strong>
      <Button
        type="button"
        size="icon"
        :disabled="!canAdd"
        aria-label="Add item"
        title="Add item"
        v-bind="shadcnProps('AddButton')"
        @click="add"
      >
        <PlusIcon aria-hidden="true" />
      </Button>
    </div>
    <div class="jsonforms-shadcn-array-table-wrap">
      <Table class="jsonforms-shadcn-array-table">
        <TableHeader v-if="control.schema.type === 'object'">
          <TableRow>
            <TableHead v-for="propName in validColumnProps" :key="propName">
              {{ title(propName) }}
              <span v-if="isRequired(propName)" class="jsonforms-shadcn-array-required">*</span>
            </TableHead>
            <TableHead v-if="control.enabled" class="jsonforms-shadcn-array-actions-column" />
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow
            v-for="(_item, index) in control.data ?? []"
            :key="control.path + '-' + index"
            :class="styles.arrayList.item"
          >
            <TableCell
              v-for="propName in validColumnProps"
              :key="control.path + '-' + index + '-' + propName"
            >
              <DispatchCell v-bind="arrayDispatchProps(input.control, propName, index)" />
            </TableCell>
            <TableCell v-if="control.enabled" class="jsonforms-shadcn-array-actions-column">
              <div class="jsonforms-shadcn-array-actions">
                <Button
                  v-if="appliedOptions.showSortButtons"
                  type="button"
                  variant="outline"
                  size="icon-xs"
                  :disabled="index === 0"
                  aria-label="Move up"
                  title="Move up"
                  @click="moveUp(index)"
                >
                  <ChevronUpIcon aria-hidden="true" />
                </Button>
                <Button
                  v-if="appliedOptions.showSortButtons"
                  type="button"
                  variant="outline"
                  size="icon-xs"
                  :disabled="index === dataLength - 1"
                  aria-label="Move down"
                  title="Move down"
                  @click="moveDown(index)"
                >
                  <ChevronDownIcon aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="icon-xs"
                  :disabled="!canRemove"
                  :aria-label="`Remove item ${index + 1}`"
                  :title="`Remove item ${index + 1}`"
                  v-bind="shadcnProps('RemoveButton')"
                  @click="remove(index)"
                >
                  <Trash2Icon aria-hidden="true" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
          <TableRow v-if="dataLength === 0">
            <TableCell
              :colspan="validColumnProps.length + (control.enabled ? 1 : 0)"
              :class="styles.arrayList.noData"
            >
              No data
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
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
import { ChevronDownIcon, ChevronUpIcon, PlusIcon, Trash2Icon } from '@lucide/vue';
import startCase from 'lodash/startCase';
import { computed } from 'vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@jsonforms-vue-shadcn-ui/table';
import { isControlEditable, useShadcnProps, useControlAppliedOptions } from '../util';
import { useStyles } from '../styles';
import { arrayDispatchProps } from './common';

const props = defineProps(rendererProps<ControlElement>());
const input = useJsonFormsArrayControl(props as RendererProps<ControlElement>);
const appliedOptions = useControlAppliedOptions(input);
const styles = useStyles(input.control.value.uischema);
const shadcnProps = useShadcnProps(appliedOptions);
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
const title = (propName: string) =>
  control.value.schema.properties?.[propName]?.title ?? startCase(propName);
const isRequired = (propName: string) =>
  !!propName && control.value.schema.required?.includes(propName);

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
</script>
