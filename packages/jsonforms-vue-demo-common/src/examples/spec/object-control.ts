import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/object-control/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/object-control/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/object-control/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/object-control/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/object-control/uischema.json';
import registry from '@chobantonov/jsonforms-extended-spec/examples/object-control/uischemas.json';
import { createLocalizedExample } from '../definitions';
import { addSpecTranslationKeys } from './specTranslations';

export const createSpecObjectControl = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-object-control',
      label: 'Spec · Object Control',
      schema: addSpecTranslationKeys(
        schema,
        'specObjectControl.schema',
        translations.en,
      ) as JsonSchema,
      uischema: addSpecTranslationKeys(
        uischema,
        'specObjectControl.ui',
        translations.en,
      ) as UISchemaElement,
      uischemas: registry,
      data,
      config,
    },
    translations,
    getLocale,
  );
