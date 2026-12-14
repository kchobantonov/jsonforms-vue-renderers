import { fileControlTester } from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  labelCellSummary,
  tableColumns,
  tableCellOptions,
  type TableColumn,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { type ControlElement, type mapStateToArrayControlProps } from '@jsonforms/core';
import type { IconValue } from '@jsonforms/vue-vuetify';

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

export function resolveTableCellUiSchema(
  control: Pick<ArrayControl, 'schema' | 'uischema'>,
  propertyName: string,
  rowBound = tableColumns(control.schema, control.uischema.options?.columnDefs).find(
    ({ field }) => field === propertyName,
  )?.scope === '#',
): ControlElement {
  const scope =
    !rowBound && control.schema.properties && propertyName ? `#/properties/${propertyName}` : '#';
  return {
    type: 'Control',
    scope,
    label: false,
    options: {
      ...tableCellOptions(control.uischema.options, propertyName),
      table: true,
      tableCell: true,
    },
  };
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
