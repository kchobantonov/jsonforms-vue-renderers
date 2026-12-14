import type { JsonSchema, Layout } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/ag-grid/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/ag-grid/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/ag-grid/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/ag-grid/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/ag-grid/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecTableColumns = (getLocale: () => string, includeGrid: boolean) =>
  createLocalizedExample(
    {
      name: 'spec-table-columns',
      label: 'Spec · Table Columns',
      schema: schema as unknown as JsonSchema,
      uischema: (includeGrid ? uischema : uischema.elements[0]) as Layout,
      data,
      config,
    },
    translations,
    getLocale,
  );
