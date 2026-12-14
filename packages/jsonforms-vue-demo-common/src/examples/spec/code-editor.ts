import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/code-editor/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/code-editor/uischema.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/code-editor/data.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/code-editor/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecCodeEditor = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-code-editor',
      label: 'Spec · Code Editor',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      data,
    },
    translations,
    getLocale,
  );
