import type { ExampleInputDescription } from '../legacy-types.js';
import { registerExamples } from '../legacy-register.js';
import data from './data.json';
import schema from './schema.json';

export const input: ExampleInputDescription = { schema, data };

registerExamples([
  {
    name: 'no-ui-schema',
    label: 'Generate UI Schema',
    input,
  },
]);
