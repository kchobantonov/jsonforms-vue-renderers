import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/categorization/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/categorization/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/categorization/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/categorization/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/categorization/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecCategorization = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-categorization',
      label: 'Spec · Categorization',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
