import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/additional-errors/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/additional-errors/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/additional-errors/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/additional-errors/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/additional-errors/translations.json';
import { createLocalizedExample } from '../definitions';

export const additionalErrorsExampleName = 'spec-additional-errors';

export const createSpecAdditionalErrors = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: additionalErrorsExampleName,
      label: 'Spec · Additional Errors',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
