import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/array-choices/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/array-choices/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/array-choices/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/array-choices/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/array-choices/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecArrayChoices = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-array-choices',
      label: 'Spec · Array Choices',
      schema: schema as unknown as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
