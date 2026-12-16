import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/tuple-control/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/tuple-control/uischema.json';
import registry from '@chobantonov/jsonforms-extended-spec/examples/tuple-control/uischemas.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/tuple-control/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/tuple-control/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/tuple-control/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecTupleControl = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-tuple-control',
      label: 'Spec · Tuple Control',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      uischemas: registry,
      data,
      config,
    },
    translations,
    getLocale,
  );
