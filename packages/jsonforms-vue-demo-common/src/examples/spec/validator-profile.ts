import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/validator-profile/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/validator-profile/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/validator-profile/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/validator-profile/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/validator-profile/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecValidatorProfile = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-validator-profile',
      label: 'Spec · Validator Profile (Ajv)',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
