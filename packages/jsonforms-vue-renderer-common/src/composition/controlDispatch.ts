import {
  composePaths,
  createCombinatorRenderInfos,
  Resolve,
  type CombinatorSubSchemaRenderInfo,
  type ControlElement,
  type LayoutProps,
  type UISchemaElement,
} from '@jsonforms/core';
import type { ComputedRef } from 'vue';
import { tableCellOptions, type TableColumn } from '../collections/tableSummaries';
import { authoredReferenceSchema } from '../objects/schemaConjunction';

export const controlDispatchProps = (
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

export function layoutChildDispatchProps(
  layout: ComputedRef<LayoutProps>,
  element: UISchemaElement,
  index: number,
) {
  const { schema, path } = layout.value;
  return controlDispatchProps(layout, schema, element, path, `${path}-${index}`);
}

const arrayItemUiSchema = (schema: any, propName?: string): ControlElement => ({
  type: 'Control',
  scope: schema.type === 'object' && propName ? '#/properties/' + propName : '#',
  label: false,
});

export const arrayCellDispatchProps = (
  control: ComputedRef<any>,
  column: TableColumn,
  index: number,
) => {
  const propName = column.scope === '#' ? '' : column.field;
  const arrayItemPath = composePaths(control.value.path, String(index));
  const props = controlDispatchProps(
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
    composePaths(arrayItemPath, propName),
    control.value.path + '-' + index + '-' + propName + '-dispatch',
  ) as ReturnType<typeof controlDispatchProps> & { uischema: ControlElement };
  return {
    ...props,
    arrayItemPath,
    authoredSchema: authoredReferenceSchema(control.value.schema, props.uischema),
  };
};

export const combinatorRenderInfos = (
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
