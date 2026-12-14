import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/password-control/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/password-control/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/password-control/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/password-control/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/password-control/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecPasswordControl = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-password-control',
      label: 'Spec · Password Control',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
