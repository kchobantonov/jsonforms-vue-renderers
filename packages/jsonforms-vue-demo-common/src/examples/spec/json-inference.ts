import type { UISchemaElement } from '@jsonforms/core';
import translations from '@chobantonov/jsonforms-extended-spec/examples/json-inference/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/json-inference/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecJsonInference = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-json-inference',
      label: 'Spec · JSON Inference',
      uischema: uischema as UISchemaElement,
      data: undefined,
    },
    translations,
    getLocale,
  );
