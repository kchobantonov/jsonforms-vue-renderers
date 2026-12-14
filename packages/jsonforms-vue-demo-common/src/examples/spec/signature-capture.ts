import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/signature-capture/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/signature-capture/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/signature-capture/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/signature-capture/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/signature-capture/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecSignatureCapture = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-signature-capture',
      label: 'Spec · Signature Capture',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
      config,
    },
    translations,
    getLocale,
  );
