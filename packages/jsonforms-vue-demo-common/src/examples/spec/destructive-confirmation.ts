import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/destructive-confirmation/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/destructive-confirmation/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/destructive-confirmation/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/destructive-confirmation/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/destructive-confirmation/uischema.json';
import { createLocalizedExample } from '../definitions';
import { addSpecTranslationKeys } from './specTranslations';

export const createSpecDestructiveConfirmation = (getLocale: () => string) => {
  return createLocalizedExample(
    {
      name: 'spec-destructive-confirmation',
      label: 'Spec · Destructive-change Confirmation',
      schema: addSpecTranslationKeys(
        schema,
        'specDestructiveConfirmation.schema',
        translations.en,
      ) as JsonSchema,
      uischema: addSpecTranslationKeys(
        uischema,
        'specDestructiveConfirmation.ui',
        translations.en,
      ) as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
};
