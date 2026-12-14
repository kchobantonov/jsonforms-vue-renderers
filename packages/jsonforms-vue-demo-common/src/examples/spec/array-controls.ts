import type { JsonSchema, Layout, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/array-controls/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/array-controls/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/array-controls/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/array-controls/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/array-controls/uischema.json';
import { createLocalizedExample } from '../definitions';

function excludeGrid(layout: Layout): Layout {
  return {
    ...layout,
    elements: layout.elements.flatMap((node): UISchemaElement[] => {
      if (
        node.options?.variant === 'ag-grid' ||
        (node.type === 'Category' && (node as Layout & { label?: string }).label === 'AG Grid')
      )
        return [];
      return 'elements' in node ? [excludeGrid(node as Layout)] : [node];
    }),
  };
}

export const createSpecArrayControls = (getLocale: () => string, includeGrid: boolean) =>
  createLocalizedExample(
    {
      name: 'spec-array-controls',
      label: 'Spec · Array Controls',
      schema: schema as unknown as JsonSchema,
      uischema: includeGrid ? (uischema as Layout) : excludeGrid(uischema as Layout),
      data,
      config,
    },
    translations,
    getLocale,
  );
