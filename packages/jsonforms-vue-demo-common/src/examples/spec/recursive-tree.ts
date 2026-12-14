import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/uischema.json';
import registry from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/uischemas.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/recursive-tree/translations.json';
import { createLocalizedExample, type DemoExample } from '../definitions';

const uischemas = registry.map(({ match, uischema }) => {
  const keys = match.schemaPointer
    .slice(1)
    .split('/')
    .map((key) => key.replace(/~1/g, '/').replace(/~0/g, '~'));
  const tester = `(schema) => ${JSON.stringify(keys)}.reduce((value, key) => value?.[key], schema) === ${JSON.stringify(match.equals)} ? ${match.rank} : -1`;
  return { tester, uischema };
}) as unknown as DemoExample['uischemas'];

export const createSpecRecursiveTree = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-recursive-tree',
      label: 'Spec · Recursive tree',
      schema: schema as unknown as JsonSchema,
      uischema: uischema as UISchemaElement,
      uischemas,
      data,
      config,
    },
    translations,
    getLocale,
  );
