import { createLocalizedExample } from '../definitions';

export const createRecursiveObjectExample = (getLocale: () => string) =>
  createLocalizedExample(
    {
      name: 'recursive-object',
      label: 'Recursive object',
      schema: {
        type: 'object',
        properties: {
          name: { type: 'string', title: 'Name' },
          child: { $ref: '#' },
        },
        required: ['name', 'child'],
        additionalProperties: false,
      },
      uischema: { type: 'Control', scope: '#' },
      data: { name: 'Root', child: { name: 'Leaf' } },
    },
    {
      en: { 'object.create': 'Create object' },
      bg: { 'object.create': 'Създаване на обект' },
    },
    getLocale,
  );
