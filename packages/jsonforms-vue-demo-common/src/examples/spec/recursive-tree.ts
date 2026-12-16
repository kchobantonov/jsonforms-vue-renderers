import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/uischema.json';
import registry from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/uischemas.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/translations.json';
import { createLocalizedExample } from '../definitions';

export const createSpecRecursiveTree = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-recursive-tree',
      label: 'Spec · Recursive tree',
      schema: schema as unknown as JsonSchema,
      uischema: uischema as UISchemaElement,
      uischemas: registry,
      data,
      config,
    },
    translations,
    getLocale,
  );
