import type { UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/json-editor/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/json-editor/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/json-editor/uischema.json';
import { createLocalizedExample } from '../definitions';

export const createSpecJsonEditor = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-json-editor',
      label: 'Spec · JSON Editor',
      schema,
      uischema: uischema as UISchemaElement,
      data: undefined,
    },
    translations,
    getLocale,
  );
