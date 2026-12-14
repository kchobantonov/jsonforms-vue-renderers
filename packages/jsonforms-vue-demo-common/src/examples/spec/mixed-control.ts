import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/mixed-control/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/mixed-control/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/mixed-control/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/mixed-control/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/mixed-control/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecMixedControl = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-mixed-control',
      label: 'Spec · Mixed Control',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
