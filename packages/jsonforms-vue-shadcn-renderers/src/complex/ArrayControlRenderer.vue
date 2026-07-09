<template>
  <div v-if="control.visible" :class="styles.arrayList.root">
    <div :class="styles.arrayList.toolbar">
      <strong :class="styles.arrayList.title">{{ control.label }}</strong>
      <button
        type="button"
        class="jsonforms-shadcn-button jsonforms-shadcn-button-primary jsonforms-shadcn-button-icon"
        :disabled="!canAdd"
        aria-label="Add item"
        title="Add item"
        v-bind="shadcnProps('AddButton')"
        @click="add"
      >
        <PlusIcon />
      </button>
    </div>
    <div v-if="dataLength === 0" :class="styles.arrayList.noData">No items</div>
    <div
      v-for="(_item, index) in control.data ?? []"
      v-else
      :key="control.path + '-' + index"
      :class="styles.arrayList.item"
      v-bind="shadcnProps('ArrayItem')"
    >
      <div :class="styles.arrayList.itemHeader">
        <strong>{{ control.label ?? 'Item' }} {{ index + 1 }}</strong>
        <button
          type="button"
          class="jsonforms-shadcn-button jsonforms-shadcn-button-danger jsonforms-shadcn-button-icon"
          :disabled="!canRemove"
          :aria-label="`Remove item ${index + 1}`"
          :title="`Remove item ${index + 1}`"
          v-bind="shadcnProps('RemoveButton')"
          @click="remove(index)"
        >
          <TrashIcon />
        </button>
      </div>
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
    </div>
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
import startCase from 'lodash/startCase';
import { computed, defineComponent, h } from 'vue';
import {
  isControlEditable,
  useShadcnProps,
  useControlAppliedOptions,
} from '../util';
import { useStyles } from '../styles';
import { arrayDispatchProps } from './common';

const createIcon = (name: string, paths: string[]) =>
  defineComponent({
    name,
    setup() {
      return () =>
        h(
          'svg',
          {
            viewBox: '0 0 24 24',
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': 2,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            focusable: 'false',
            'aria-hidden': 'true',
          },
          paths.map((d) => h('path', { d })),
        );
    },
  });

const PlusIcon = createIcon('PlusIcon', ['M12 5v14', 'M5 12h14']);
const TrashIcon = createIcon('TrashIcon', [
  'M3 6h18',
  'M8 6V4h8v2',
  'M19 6l-1 14H6L5 6',
  'M10 11v6',
  'M14 11v6',
]);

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
