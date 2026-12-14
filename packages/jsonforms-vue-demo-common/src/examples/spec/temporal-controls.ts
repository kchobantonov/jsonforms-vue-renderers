import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/temporal-controls/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/temporal-controls/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/temporal-controls/data.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/temporal-controls/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecTemporalControls = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-temporal-controls',
      label: 'Spec · Temporal Controls',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
    },
    translations,
    getLocale,
  );
