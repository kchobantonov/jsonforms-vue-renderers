import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import data from '@chobantonov/jsonforms-extended-spec/examples/cron-control/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/cron-control/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/cron-control/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/cron-control/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecCronControl = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-cron-control',
      label: 'Spec · Cron Control',
      schema: schema as unknown as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
    },
    translations,
    getLocale,
  );
