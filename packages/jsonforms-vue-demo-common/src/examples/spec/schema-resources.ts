import type { JsonSchema } from '@jsonforms/core';
import { createLocalizedExample } from '../definitions';

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://example.test/tree.json',
  type: 'object',
  $defs: {
    Node: {
      $id: 'node.json',
      $anchor: 'node',
      type: 'object',
      properties: {
        label: { type: 'string', title: 'Node label', minLength: 2 },
        child: { $ref: '#node' },
      },
    },
  },
  properties: { node: { $ref: 'node.json#node' } },
} as JsonSchema;

export const createSchemaResourcesExample = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'schema-resources',
      label: 'Nested schema resources',
      schema,
      uischema: { type: 'Control', scope: '#/properties/node' },
      data: { node: { label: 'Root', child: { label: 'Leaf' } } },
    },
    {
      en: { 'object.create': 'Create object' },
      bg: { 'object.create': 'Създаване на обект' },
    },
    getLocale,
  );
