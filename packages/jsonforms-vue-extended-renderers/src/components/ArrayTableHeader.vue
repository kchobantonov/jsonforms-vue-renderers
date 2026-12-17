<template>
  <colgroup v-if="showWidths">
    <col v-if="selectionWidth" :style="{ width: selectionWidth + 'px' }" />
    <col
      v-for="column in columns"
      :key="column.field"
      :style="{ width: widths.width(column) + 'px' }"
    />
    <col v-if="editable" :style="{ width: actionWidth + 'px' }" />
  </colgroup>
  <component :is="elements.header" v-if="showHeader">
    <component :is="elements.row">
      <slot name="selection" />
      <component
        :is="elements.head"
        v-for="column in columns"
        :key="column.field"
        :data-table-column="column.field"
        class="jsonforms-table-column-heading"
        scope="col"
      >
        {{ title(column) }}
        <span
          v-if="isRequired(column)"
          :class="requiredClass"
          aria-hidden="true"
          data-jsonforms-required-column
          >*</span
        >
        <TableColumnResize
          :column="column"
          :title="title(column)"
          @resize="(width, table) => widths.resize(column, width, table)"
        />
      </component>
      <component :is="elements.head" v-if="editable" :class="actionsClass" scope="col" />
    </component>
  </component>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue';
import TableColumnResize from './TableColumnResize.vue';
import {
  type TableColumn,
  type useTableColumnWidths,
} from '@chobantonov/jsonforms-vue-renderer-common';

const props = defineProps<{
  columns: TableColumn[];
  widths: ReturnType<typeof useTableColumnWidths>;
  actionWidth: number;
  selectionWidth?: number;
  title: (column: TableColumn) => string;
  editable: boolean;
  actionsClass: string;
  requiredFields?: string[];
  showRequiredMarker?: (column: TableColumn) => boolean;
  requiredClass?: string;
  components?: { header: Component; row: Component; head: Component };
}>();
const native = { header: 'thead', row: 'tr', head: 'th' };
const elements = computed(() => props.components ?? native);
const showWidths = computed(() => props.widths.fixed.value && props.columns.length > 0);
const showHeader = computed(
  () => !!props.selectionWidth || props.columns.length > 0 || props.editable,
);
const isRequired = (column: TableColumn) =>
  props.showRequiredMarker?.(column) ?? props.requiredFields?.includes(column.field);
</script>
