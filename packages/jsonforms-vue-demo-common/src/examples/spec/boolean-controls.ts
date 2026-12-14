import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/boolean-controls/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/boolean-controls/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/boolean-controls/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/boolean-controls/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/boolean-controls/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecBooleanControls = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-boolean-controls',
      label: 'Spec · Boolean Controls',
      schema: schema as unknown as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
