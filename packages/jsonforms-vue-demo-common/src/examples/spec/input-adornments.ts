import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import data from '@chobantonov/jsonforms-extended-spec/examples/input-adornments/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/input-adornments/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/input-adornments/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/input-adornments/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecInputAdornments = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-input-adornments',
      label: 'Spec · Input Adornments',
      schema: schema as unknown as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
    },
    translations,
    getLocale,
  );
