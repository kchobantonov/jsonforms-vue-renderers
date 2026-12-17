import type { useJsonFormsArrayControl } from '@jsonforms/vue';
import type { JsonSchema } from '@jsonforms/core';
import { computed, ref, type Ref } from 'vue';
import { isControlEditable, type useControlAppliedOptions } from '../controls/controlOptions';
import { createArrayItemValue } from './arrayItemDefaults';
import { useArrayTableRows } from './arrayTablePages';
import { useArrayTranslations } from './arrayTranslations';
import { useArrayRowRemoval } from './useArrayRowRemoval';
import { useTableColumnWidths } from './tableColumnWidths';
import { tableColumns } from './tableSummaries';
import { useTableColumnPresentation } from './tableColumnPresentation';

export function arrayTableAdd(
  input: Pick<ReturnType<typeof useJsonFormsArrayControl>, 'control' | 'addItem'>,
  canAdd: Ref<boolean>,
  addAndReveal: ReturnType<typeof useArrayTableRows>['addAndReveal'],
) {
  return () => {
    if (!canAdd.value) return;
    void addAndReveal(() => {
      if (!canAdd.value) return;
      const { path, schema, rootSchema } = input.control.value;
      input.addItem(path, createArrayItemValue(schema, rootSchema))();
    });
  };
}

export function useArrayTableControl(
  input: ReturnType<typeof useJsonFormsArrayControl>,
  appliedOptions: ReturnType<typeof useControlAppliedOptions>,
  dispatchSchema?: () => JsonSchema,
) {
  const control = computed(() => input.control.value);
  const translations = useArrayTranslations(control);
  const tableRoot = ref<HTMLElement>();
  const { addAndReveal, detail, ...tableRows } = useArrayTableRows(control, () => tableRoot.value);
  const editable = computed(() => isControlEditable(control.value));
  const hasActions = computed(() => editable.value || !!detail.options.value);
  const dataLength = computed(() => {
    const data = control.value.data;
    return Array.isArray(data) ? data.length : 0;
  });
  const columns = computed(() =>
    tableColumns(control.value.schema, appliedOptions.value.columnDefs),
  );
  const actionWidth = computed(
    () =>
      (editable.value ? (appliedOptions.value.showSortButtons ? 144 : 64) : 0) +
      (detail.options.value ? 130 : 0),
  );
  const columnWidths = useTableColumnWidths(
    () => columns.value,
    () => actionWidth.value,
  );
  const removal = useArrayRowRemoval(
    control,
    appliedOptions,
    detail,
    (path, indices) => input.removeItems?.(path, indices)(),
    'arrayTable',
    () => tableRoot.value,
    dispatchSchema,
  );
  const canAdd = computed(
    () =>
      editable.value &&
      appliedOptions.value.disableAdd !== true &&
      dataLength.value < removal.bounds.value.maxItems,
  );
  const canRemove = removal.canRemoveAny;

  const add = arrayTableAdd(input, canAdd, addAndReveal);
  const remove = (index: number, event: MouseEvent) => removal.requestRemoval([index], event);
  const moveUp = (index: number) =>
    detail.mutate(index, (target) => input.moveUp?.(control.value.path, target)());
  const moveDown = (index: number) =>
    detail.mutate(index, (target) => input.moveDown?.(control.value.path, target)());
  const presentation = useTableColumnPresentation(control);

  return {
    ...tableRows,
    control,
    translations,
    tableRoot,
    detail,
    editable,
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
    ...presentation,
  };
}
