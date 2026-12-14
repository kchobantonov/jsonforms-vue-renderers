import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/collection-pagination/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/collection-pagination/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/collection-pagination/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/collection-pagination/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/collection-pagination/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecCollectionPagination = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-collection-pagination',
      label: 'Spec · Collection Pagination',
      schema: schema as unknown as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
