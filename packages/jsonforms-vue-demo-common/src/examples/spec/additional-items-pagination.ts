import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/additional-items-pagination/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/additional-items-pagination/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/additional-items-pagination/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/additional-items-pagination/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/additional-items-pagination/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecAdditionalItemsPagination = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-additional-items-pagination',
      label: 'Spec · Additional Items Pagination',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
