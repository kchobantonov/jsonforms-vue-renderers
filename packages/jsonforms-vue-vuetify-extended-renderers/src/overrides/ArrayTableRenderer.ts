import {
  fileControlTester,
  resolveTableCellUiSchema,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { labelCellSummary, type TableColumn } from '@chobantonov/jsonforms-vue-renderer-common';
import { type mapStateToArrayControlProps } from '@jsonforms/core';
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

export { resolveTableCellUiSchema };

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
