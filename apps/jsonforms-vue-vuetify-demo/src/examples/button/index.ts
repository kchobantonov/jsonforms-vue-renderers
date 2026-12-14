import type { ExampleInputDescription } from '@/core/types';
import { registerExamples } from '../register';
import { onHandleAction } from './actions';
import data from './data.json';
import schema from './schema.json';
import uischema from './uischema.json';

export const buttonInput: ExampleInputDescription = {
  schema,
  uischema,
  data,
  config: { jsonformsExtended: { security: { allowScriptEvaluation: true } } },
  onHandleAction,
};

registerExamples([
  {
    name: 'button',
    label: 'Button',
    input: buttonInput,
  },
]);
