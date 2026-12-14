import { createDefaultValue } from '@jsonforms/core';
import type { useJsonFormsArrayControl } from '@jsonforms/vue';
import { computed, ref } from 'vue';
import { isControlEditable, type useControlAppliedOptions } from '../controls/controlOptions';
import { useArrayTableRows } from './arrayTablePages';
import { useArrayRowRemoval } from './useArrayRowRemoval';
import { useTableColumnWidths } from './tableColumnWidths';
import { tableColumns, tableColumnTitle, type TableColumn } from './tableSummaries';

export function useArrayTableControl(
  input: ReturnType<typeof useJsonFormsArrayControl>,
  appliedOptions: ReturnType<typeof useControlAppliedOptions>,
) {
  const control = computed(() => input.control.value);
  const tableRoot = ref<HTMLElement>();
  const { addAndReveal, detail, ...tableRows } = useArrayTableRows(control, () => tableRoot.value);
  const hasActions = computed(() => control.value.enabled || !!detail.options.value);
  const dataLength = computed(() => {
    const data = control.value.data;
    return Array.isArray(data) ? data.length : 0;
  });
  const columns = computed(() =>
    tableColumns(control.value.schema, appliedOptions.value.columnDefs),
  );
  const actionWidth = computed(
    () =>
      (control.value.enabled ? (appliedOptions.value.showSortButtons ? 144 : 64) : 0) +
      (detail.options.value ? 130 : 0),
  );
  const columnWidths = useTableColumnWidths(
    () => columns.value,
    () => actionWidth.value,
  );
  const canAdd = computed(
    () =>
      isControlEditable(control.value) &&
      appliedOptions.value.disableAdd !== true &&
      (!appliedOptions.value.restrict ||
        control.value.arraySchema?.maxItems === undefined ||
        dataLength.value < control.value.arraySchema.maxItems),
  );
  const removal = useArrayRowRemoval(
    control,
    appliedOptions,
    detail,
    (path, indices) => input.removeItems?.(path, indices)(),
    'arrayTable',
    () => tableRoot.value,
  );
  const canRemove = computed(() => removal.canRemove([0]));

  const add = () => {
    if (!canAdd.value) return;
    void addAndReveal(
      input.addItem(
        control.value.path,
        createDefaultValue(control.value.schema, control.value.rootSchema),
      ),
    );
  };
  const remove = (index: number, event: MouseEvent) => removal.requestRemoval([index], event);
  const moveUp = (index: number) =>
    detail.mutate(index, (target) => input.moveUp?.(control.value.path, target)());
  const moveDown = (index: number) =>
    detail.mutate(index, (target) => input.moveDown?.(control.value.path, target)());
  const title = (column: TableColumn) => tableColumnTitle(control.value.schema, column);

  return {
    ...tableRows,
    control,
    tableRoot,
    detail,
    hasActions,
    dataLength,
    columns,
    actionWidth,
    columnWidths,
    canAdd,
    canRemove,
    add,
    remove,
    removal,
    moveUp,
    moveDown,
    title,
  };
}
