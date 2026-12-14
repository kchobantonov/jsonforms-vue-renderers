import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/layout-sizing/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/layout-sizing/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/layout-sizing/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/layout-sizing/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/layout-sizing/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecLayoutSizing = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-layout-sizing',
      label: 'Spec · Layout Sizing',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
