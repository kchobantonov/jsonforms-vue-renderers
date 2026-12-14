import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/presentation/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/presentation/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/presentation/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/presentation/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/presentation/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecPresentation = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-presentation',
      label: 'Spec · Presentation',
      schema: schema as unknown as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
