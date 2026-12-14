import type { JsonSchema, Layout } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/table-row-details/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/table-row-details/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/table-row-details/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/table-row-details/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/table-row-details/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecTableRowDetails = (getLocale: () => string, includeGrid: boolean) =>
  createLocalizedExample(
    {
      name: 'spec-table-row-details',
      label: 'Spec · Table Row Details',
      schema: schema as unknown as JsonSchema,
      uischema: {
        ...uischema,
        elements: includeGrid ? uischema.elements : uischema.elements.slice(0, 3),
      } as Layout,
      data,
      config,
    },
    translations,
    getLocale,
  );
