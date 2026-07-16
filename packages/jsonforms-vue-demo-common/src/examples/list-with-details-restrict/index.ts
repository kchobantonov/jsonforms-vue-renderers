import type { ExampleInputDescription } from '../legacy-types.js';
import { registerExamples } from '../legacy-register.js';
import data from './data.json';
import schema from './schema.json';
import uischema from './uischema.json';

export const input: ExampleInputDescription = { schema, uischema, data };

registerExamples([
  {
    name: 'list-with-details-restrict',
    label: 'List With Details Min/Max Items',
    input,
  },
]);
