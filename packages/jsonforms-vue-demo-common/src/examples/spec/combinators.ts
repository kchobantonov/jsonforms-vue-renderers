import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/combinators/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/combinators/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/combinators/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/combinators/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/combinators/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecCombinators = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-combinators',
      label: 'Spec · Combinators',
      schema: schema as unknown as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
