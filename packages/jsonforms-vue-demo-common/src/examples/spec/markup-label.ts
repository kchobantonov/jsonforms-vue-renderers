import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/markup-label/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/markup-label/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/markup-label/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/markup-label/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/markup-label/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecMarkupLabel = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-markup-label',
      label: 'Spec · Label Markup',
      schema: schema as unknown as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
