import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/conditional-fields/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/conditional-fields/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/conditional-fields/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/conditional-fields/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/conditional-fields/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecConditionalFields = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-conditional-fields',
      label: 'Spec · Conditional Fields',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
