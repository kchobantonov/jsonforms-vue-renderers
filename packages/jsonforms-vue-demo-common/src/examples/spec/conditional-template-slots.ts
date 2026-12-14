import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/conditional-template-slots/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/conditional-template-slots/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/conditional-template-slots/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/conditional-template-slots/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/conditional-template-slots/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecConditionalTemplateSlots = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-conditional-template-slots',
      label: 'Spec · Conditional Template Slots',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
