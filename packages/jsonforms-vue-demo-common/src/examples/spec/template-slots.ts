import { NOT_APPLICABLE, type JsonSchema, type UISchemaElement } from '@jsonforms/core';
import data from '@chobantonov/jsonforms-extended-spec/examples/template-slots/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/template-slots/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/template-slots/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/template-slots/uischema.json';
import uischemas from '@chobantonov/jsonforms-extended-spec/examples/template-slots/uischemas.json';
import { createLocalizedExample } from '../definitions';

export const createSpecTemplateSlots = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-template-slots',
      label: 'Spec · Templates and Slots',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      uischemas: uischemas.map(({ uischema }) => ({
        uischema: uischema as UISchemaElement,
        tester: () => NOT_APPLICABLE,
      })),
      data,
    },
    translations,
    getLocale,
  );
