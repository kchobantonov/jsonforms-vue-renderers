import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/label-interpolation/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/label-interpolation/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/label-interpolation/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/label-interpolation/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/label-interpolation/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecLabelInterpolation = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-label-interpolation',
      label: 'Spec · Label Interpolation',
      schema: schema as unknown as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
