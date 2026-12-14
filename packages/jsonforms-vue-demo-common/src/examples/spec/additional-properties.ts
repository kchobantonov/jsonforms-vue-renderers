import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/additional-properties/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/additional-properties/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/additional-properties/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/additional-properties/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/additional-properties/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecAdditionalProperties = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-additional-properties',
      label: 'Spec · Additional Properties',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
