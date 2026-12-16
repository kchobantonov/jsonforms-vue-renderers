import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/choice-controls/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/choice-controls/uischema.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/choice-controls/config.json';
import registry from '@chobantonov/jsonforms-extended-spec/examples/choice-controls/uischemas.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/choice-controls/data.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/choice-controls/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecChoiceControls = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-choice-controls',
      label: 'Spec · Choice Controls',
      schema: schema as unknown as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
      uischemas: registry,
    },
    translations,
    getLocale,
  );
