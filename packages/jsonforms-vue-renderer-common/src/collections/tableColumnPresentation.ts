import {
  composePaths,
  encode,
  getI18nKey,
  Resolve,
  type StatePropsOfArrayControl,
} from '@jsonforms/core';
import { useTranslator } from '@jsonforms/vue';
import type { Ref } from 'vue';
import { tableCellOptions, tableColumnTitle, type TableColumn } from './tableSummaries';

type TableBinding = Pick<
  StatePropsOfArrayControl,
  'schema' | 'rootSchema' | 'path' | 'uischema' | 'config'
>;

function columnBinding({ schema, rootSchema, path }: TableBinding, column: TableColumn) {
  if (column.scope === '#' || (column.field === '' && schema.type !== 'object'))
    return { valueSchema: schema, valuePath: path };
  return {
    valueSchema: Resolve.schema(schema, `#/properties/${encode(column.field)}`, rootSchema),
    valuePath: composePaths(path, column.field),
  };
}

export function useTableColumnPresentation(control: Readonly<Ref<TableBinding>>) {
  const translate = useTranslator();

  function title(column: TableColumn, defaultTitle?: string) {
    if (column.headerName !== undefined) return column.headerName;
    const { valueSchema, valuePath } = columnBinding(control.value, column);
    const fallback =
      defaultTitle ?? valueSchema?.title ?? tableColumnTitle(control.value.schema, column);
    if (fallback === '') return fallback;
    return (
      translate.value(getI18nKey(valueSchema, undefined, valuePath, 'label'), fallback, {
        schema: valueSchema,
      }) ?? fallback
    );
  }

  function showRequiredMarker(column: TableColumn) {
    const { schema, uischema, config } = control.value;
    if (column.scope === '#' || !schema.required?.includes(column.field)) return false;
    const hidden = tableCellOptions(uischema.options, column.field).hideRequiredAsterisk;
    return (hidden ?? config?.hideRequiredAsterisk) !== true;
  }

  return { title, showRequiredMarker };
}
