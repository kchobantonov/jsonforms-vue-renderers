import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/null-control/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/null-control/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/null-control/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/null-control/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/null-control/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecNullControl = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-null-control',
      label: 'Spec · Null Control',
      schema: schema as unknown as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    {
      ...translations,
      bg: {
        ...translations.bg,
        'null.set': 'Зададено като null',
        'null.notSet': 'Не е зададено',
        'null.invalid': 'Невалидна стойност',
      },
    },
    getLocale,
  );
