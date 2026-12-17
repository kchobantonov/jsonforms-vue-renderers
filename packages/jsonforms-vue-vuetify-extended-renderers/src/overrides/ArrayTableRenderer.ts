import {
  fileControlTester,
  resolveTableCellUiSchema,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  labelCellSummary,
  type RowDetailState,
  type TableColumn,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { type mapStateToArrayControlProps } from '@jsonforms/core';
import type { IconValue } from '@jsonforms/vue-vuetify';
import { computed, shallowRef, watch, type Ref } from 'vue';

type ArrayControl = ReturnType<typeof mapStateToArrayControlProps>;

export interface TableRowAction {
  key: string;
  label?: string;
  tooltip?: string;
  icon: IconValue;
  className?: string;
  disabled: boolean;
  run: (event: MouseEvent) => void;
}

export { resolveTableCellUiSchema };

export function useTableSelection(
  path: () => string,
  visibleRows: Readonly<Ref<readonly number[]>>,
  trackRow: RowDetailState['trackRow'],
) {
  const selected = shallowRef<Array<() => number | undefined>>([]);
  const rows = computed(() => {
    const current = new Map<number, () => number | undefined>();
    for (const locate of selected.value) {
      const index = locate();
      if (index !== undefined) current.set(index, locate);
    }
    return current;
  });
  const indices = computed(() => [...rows.value.keys()]);
  const pageCount = computed(
    () => visibleRows.value.filter((index) => rows.value.has(index)).length,
  );
  const pageSelected = computed(
    () => pageCount.value > 0 && pageCount.value === visibleRows.value.length,
  );
  const pagePartiallySelected = computed(() => !pageSelected.value && pageCount.value > 0);

  function select(indices: readonly number[], checked: boolean) {
    const next = new Map(rows.value);
    for (const index of indices) {
      if (!checked) next.delete(index);
      else if (!next.has(index)) {
        const locate = trackRow(index);
        if (locate) next.set(index, locate);
      }
    }
    selected.value = [...next.values()];
  }
  function reset() {
    selected.value = [];
  }
  watch(path, reset);
  return { rows, indices, pageSelected, pagePartiallySelected, select, reset };
}

export function visibleTableColumns(control: ArrayControl, columns: TableColumn[]): TableColumn[] {
  const { schema, rootSchema, config, uischema } = control;
  const cells = uischema.options?.cells;
  return columns.filter(({ field, scope }) => {
    const ui = resolveTableCellUiSchema(control, field, scope === '#');
    return (
      schema.properties?.[field]?.type !== 'array' ||
      Object.prototype.hasOwnProperty.call(cells ?? {}, field) ||
      labelCellSummary(ui.options?.summary) ||
      fileControlTester(ui, schema, { rootSchema, config }) >= 0
    );
  });
}
