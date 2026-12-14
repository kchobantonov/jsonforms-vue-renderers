import type { JsonSchema, UISchemaElement } from '@jsonforms/core';
import schema from '@chobantonov/jsonforms-extended-spec/examples/tuple-control/schema.json';
import uischema from '@chobantonov/jsonforms-extended-spec/examples/tuple-control/uischema.json';
import registry from '@chobantonov/jsonforms-extended-spec/examples/tuple-control/uischemas.json';
import data from '@chobantonov/jsonforms-extended-spec/examples/tuple-control/data.json';
import config from '@chobantonov/jsonforms-extended-spec/examples/tuple-control/config.json';
import translations from '@chobantonov/jsonforms-extended-spec/examples/tuple-control/translations.json';
import { createLocalizedExample, type DemoExample } from '../definitions';

const uischemas = registry.map(({ match, uischema }) => {
  const keys = match.schemaPointer
    .slice(1)
    .split('/')
    .map((key) => key.replace(/~1/g, '/').replace(/~0/g, '~'));
  // The demo registry editor keeps its testers as JSON-serializable source.
  const tester = `(schema) => ${JSON.stringify(keys)}.reduce((value, key) => value?.[key], schema) === ${JSON.stringify(match.equals)} ? ${match.rank} : -1`;
  return { tester, uischema };
}) as unknown as DemoExample['uischemas'];

export const createSpecTupleControl = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'spec-tuple-control',
      label: 'Spec · Tuple Control',
      schema: schema as JsonSchema,
      uischema: uischema as UISchemaElement,
      uischemas,
      data,
      config,
    },
    translations,
    getLocale,
  );
