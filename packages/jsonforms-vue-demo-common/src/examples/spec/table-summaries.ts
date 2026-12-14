import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/table-row-details/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/table-row-details/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/table-row-details/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/table-row-details/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/table-row-details/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecTableSummaries = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-table-summaries',
      label: 'Spec · Table Summaries',
      schema: schema as unknown as JsonSchema,
      uischema: uischema.elements[0].elements[0] as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
