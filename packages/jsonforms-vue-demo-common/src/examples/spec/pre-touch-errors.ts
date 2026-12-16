import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/pre-touch-errors/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/pre-touch-errors/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/pre-touch-errors/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/pre-touch-errors/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/pre-touch-errors/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecPreTouchErrors = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-pre-touch-errors',
      label: 'Spec · Pre-touch Error Filtering',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
