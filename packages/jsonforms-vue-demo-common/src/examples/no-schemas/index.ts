import type { ExampleInputDescription } from '../legacy-types.js';
import { registerExamples } from '../legacy-register.js';
import data from './data.json';

export const input: ExampleInputDescription = { data };

registerExamples([
  {
    name: 'no-schemas',
    label: 'Generate Both Schemas',
    input,
  },
]);
