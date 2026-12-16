import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/split-layout/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/split-layout/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/split-layout/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/split-layout/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/split-layout/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecSplitLayout = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-split-layout',
      label: 'Spec · Split layout',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
