import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/file-control/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/file-control/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/file-control/data.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/file-control/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecFileControl = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-file-control',
      label: 'Spec · File Control',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
    },
    translations,
    getLocale,
  );
