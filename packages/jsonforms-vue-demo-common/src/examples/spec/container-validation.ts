import type { JsonSchema, Layout } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/container-validation-indicator/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/container-validation-indicator/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/container-validation-indicator/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/container-validation-indicator/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/container-validation-indicator/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecContainerValidation = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-container-validation-indicator',
      label: 'Spec · Container Validation Indicator',
      schema: schema as unknown as JsonSchema,
      uischema: uischema as Layout,
      data,
      config,
    },
    translations,
    getLocale,
  );
