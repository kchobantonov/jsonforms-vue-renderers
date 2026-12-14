import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/string-controls/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/string-controls/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/string-controls/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/string-controls/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/string-controls/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecStringControls = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-string-controls',
      label: 'Spec · String Controls',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
