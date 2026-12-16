import {
  mixedTreeArrayTargets,
  retainMixedTreeValueOnUpdate,
  schemaIsReadonly,
  usePendingEdits,
} from '@chobantonov/jsonforms-vue-renderer-common';
import {
  composePaths,
  isInherentlyReadonly,
  update,
  type CoreActions,
  type StatePropsOfArrayControl,
} from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import type {
  CellEditingStartedEvent,
  CellEditingStoppedEvent,
  CellEditRequestEvent,
  ColDef,
  GridApi,
  GridOptions,
  IRowNode,
} from 'ag-grid-community';
import cloneDeep from 'lodash/cloneDeep';
import { computed, shallowRef, toRaw, watch, type Ref } from 'vue';
import { gridRowValue } from './gridRows';
import { gridCellBinding, gridLeaves, isFormColumn, type GridColumn } from './gridTableColumns';

export function useGridNativeEditing(
  control: Readonly<Ref<StatePropsOfArrayControl>>,
  authoredColumns: Readonly<Ref<GridColumn[]>>,
  sourceIndex: (id: string | undefined) => number | undefined,
  gridApi: Readonly<Ref<GridApi | null>>,
  dispatch: (action: CoreActions) => void,
) {
  const form = useJsonForms();
  const columns = computed(() => gridLeaves(authoredColumns.value));
  const session = shallowRef<ReturnType<typeof remember>>();

  usePendingEdits(form).register({
    isPending: () => session.value !== undefined,
    flush() {
      const api = gridApi.value;
      const editing = api?.getEditingCells().length;
      if (!editing && !session.value) return;
      if (editing && !api?.validateEdit()?.length) api?.stopEditing();
      // AG Grid batches edit and stop notifications in the next timer task.
      return new Promise<void>((resolve) => setTimeout(resolve, 0));
    },
    cancel() {
      const api = gridApi.value;
      if (api && !api.isDestroyed()) api.stopEditing(true);
      session.value = undefined;
    },
  });

  function rowTargets(index: number) {
    const path = composePaths(control.value.path, String(index));
    return mixedTreeArrayTargets(form.core?.data, path.split('.'));
  }

  function remember(event: CellEditingStartedEvent) {
    const index = currentIndex(event.node);
    if (index === undefined) return;
    return {
      event,
      path: control.value.path,
      schema: control.value.schema,
      targets: rowTargets(index),
    };
  }

  function start(event: CellEditingStartedEvent) {
    session.value = remember(event);
  }

  function stop(event: CellEditingStoppedEvent) {
    const active = session.value;
    if (active?.event.node !== event.node) return;
    // AG Grid dispatches the commit and stop notifications in the same edit.
    queueMicrotask(() => {
      if (session.value === active) session.value = undefined;
    });
  }

  function isCurrent(active: NonNullable<typeof session.value>, index: number | undefined) {
    if (index === undefined || active.path !== control.value.path) return false;
    if (active.schema !== control.value.schema) return false;
    const targets = rowTargets(index);
    return (
      targets.length === active.targets.length &&
      targets.every((target, i) => Object.is(target, active.targets[i]))
    );
  }

  watch(
    () => {
      const active = session.value;
      return active && !isCurrent(active, currentIndex(active.event.node)) ? active : undefined;
    },
    (invalid) => {
      if (!invalid) return;
      invalid.event.api.stopEditing(true);
      if (session.value === invalid) session.value = undefined;
    },
  );

  function currentIndex(node: IRowNode) {
    const input = control.value;
    if (!input.visible || !input.enabled || input.readonly) return;
    const index = sourceIndex(node.id);
    if (index === undefined || !Array.isArray(input.data)) return;
    if (Object.is(toRaw(input.data[index]), gridRowValue(toRaw(node.data)))) return index;
  }

  function formColumn(column: ColDef) {
    const input = control.value;
    const authored = columns.value.find((entry) =>
      column.colId ? entry.colId === column.colId : entry.field === column.field,
    );
    if (!authored || !isFormColumn(authored, input.schema)) return;

    return { field: authored.field, ...gridCellBinding(input, authored.field, authored.scope) };
  }

  function target(node: IRowNode, column: ColDef) {
    const index = currentIndex(node);
    const binding = formColumn(column);
    if (index === undefined || !binding) return;
    const input = control.value;
    const { field, rowBound, ui, schema, authoredSchema } = binding;
    const rowPath = composePaths(input.path, String(index));
    const path = rowBound ? rowPath : composePaths(rowPath, field);
    const permissionSchema = schemaIsReadonly(
      authoredSchema ?? schema,
      input.rootSchema,
      form.core?.ajv,
    )
      ? { ...schema, readOnly: true }
      : schema;
    if (
      isInherentlyReadonly(
        { jsonforms: form },
        { path },
        ui,
        permissionSchema,
        form.core?.data,
        input.config,
      )
    )
      return;
    return { rowPath, field, rowBound, schema };
  }

  function write(event: CellEditRequestEvent) {
    const binding = target(event.node, event.colDef);
    if (!binding || Object.is(event.oldValue, event.newValue)) return;
    if (binding.rowBound) {
      dispatch(
        retainMixedTreeValueOnUpdate(
          update(binding.rowPath, () => event.newValue),
          binding.schema.type,
        ),
      );
      return;
    }
    dispatch(
      update(binding.rowPath, (row) => {
        const next = { ...row, [binding.field]: event.newValue };
        if (event.newValue === undefined) delete next[binding.field];
        return next;
      }),
    );
  }

  function applySetter(event: CellEditRequestEvent, index: number) {
    const setter = event.colDef.valueSetter;
    if (typeof setter === 'string') return true;
    if (typeof setter !== 'function') return false;
    const path = composePaths(control.value.path, String(index));
    const data = cloneDeep(gridRowValue(toRaw(event.data)));
    if (setter({ ...event, data })) dispatch(update(path, () => data));
    return true;
  }

  function allowEdit(column: ColDef, defaults?: ColDef): ColDef['editable'] {
    const requested = column.editable ?? defaults?.editable;
    if (!requested) return false;
    return (params) =>
      !!target(params.node, params.colDef) &&
      (typeof requested === 'function' ? requested(params) : requested);
  }

  function unboundColumn(column: ColDef) {
    const input = control.value;
    return input.enabled && !input.readonly ? column : { ...column, editable: false };
  }

  function request(event: CellEditRequestEvent, notify: GridOptions['onCellEditRequest']) {
    const index = currentIndex(event.node);
    if (index === undefined || !event.column.isCellEditable(event.node)) return;
    const active = session.value;
    if (active?.event.node === event.node && !isCurrent(active, index)) return;
    if (!applySetter(event, index)) write(event);
    notify?.(event);
  }

  return { allowEdit, unboundColumn, request, start, stop };
}
