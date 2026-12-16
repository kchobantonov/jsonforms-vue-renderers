import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import config from '@chobantonov/jsonforms-extended-spec/examples/tree-max-depth/config.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/tree-max-depth/data.json';
import schema from '@chobantonov/jsonforms-extended-spec/examples/tree-max-depth/schema.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/tree-max-depth/translations.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/tree-max-depth/uischema.json';
import registry from '@chobantonov/jsonforms-extended-spec/examples/tree-max-depth/uischemas.json';
import { createLocalizedExample } from '../definitions';

export const createSpecTreeMaxDepth = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-tree-max-depth',
      label: 'Spec · Tree Maximum Depth',
      schema: schema as unknown as JsonSchema,
      uischema: uischema as UISchemaElement,
      uischemas: registry,
      data,
      config,
    },
    translations,
    getLocale,
  );
