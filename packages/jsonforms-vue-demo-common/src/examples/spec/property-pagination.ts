import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/property-pagination/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/property-pagination/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/property-pagination/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/property-pagination/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/property-pagination/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecPropertyPagination = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-property-pagination',
      label: 'Spec · Property Pagination',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
