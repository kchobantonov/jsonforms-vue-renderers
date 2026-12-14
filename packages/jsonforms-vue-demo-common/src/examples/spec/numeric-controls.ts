import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/numeric-controls/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/numeric-controls/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/numeric-controls/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/numeric-controls/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/numeric-controls/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecNumericControls = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-numeric-controls',
      label: 'Spec · Numeric Controls',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
