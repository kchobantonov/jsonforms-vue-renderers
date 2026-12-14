import { tableCellOptions, type TableColumn } from '@chobantonov/jsonforms-vue-renderer-common';
import {
  composePaths,
  createCombinatorRenderInfos,
  Resolve,
  type CombinatorSubSchemaRenderInfo,
  type ControlElement,
  type UISchemaElement,
} from '@jsonforms/core';
import type { ComputedRef } from 'vue';

export const dispatchProps = (
  control: ComputedRef<any>,
  schema: any,
  uischema: UISchemaElement,
  path = control.value.path,
  key?: string,
) => ({
  key,
  schema,
  uischema,
  path,
  enabled: control.value.enabled,
  readonly: control.value.readonly,
  renderers: control.value.renderers,
  cells: control.value.cells,
});

export const arrayItemUiSchema = (schema: any, propName?: string): ControlElement => ({
  type: 'Control',
  scope: schema.type === 'object' && propName ? '#/properties/' + propName : '#',
  label: false,
});

export const arrayDispatchProps = (
  control: ComputedRef<any>,
  column: TableColumn,
  index: number,
) => {
  const propName = column.scope === '#' ? '' : column.field;
  return dispatchProps(
    control,
    propName
      ? (Resolve.schema(
          control.value.schema,
          `#/properties/${propName}`,
          control.value.rootSchema,
        ) ?? control.value.schema.properties?.[propName])
      : control.value.schema,
    {
      ...arrayItemUiSchema(control.value.schema, propName),
      options: tableCellOptions(control.value.uischema.options, column.field),
    } as ControlElement,
    composePaths(composePaths(control.value.path, String(index)), propName),
    control.value.path + '-' + index + '-' + propName + '-dispatch',
  ) as ReturnType<typeof dispatchProps> & { uischema: ControlElement };
};

export const renderInfos = (
  control: ComputedRef<any>,
  keyword: 'allOf' | 'anyOf' | 'oneOf',
): CombinatorSubSchemaRenderInfo[] =>
  createCombinatorRenderInfos(
    control.value.schema[keyword],
    control.value.rootSchema,
    keyword,
    control.value.uischema,
    control.value.path,
    control.value.uischemas,
  ).filter((info) => info.uischema);
