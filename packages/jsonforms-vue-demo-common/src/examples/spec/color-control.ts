import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/color-control/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/color-control/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/color-control/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/color-control/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/color-control/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecColorControl = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-color-control',
      label: 'Spec · Color Control',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
