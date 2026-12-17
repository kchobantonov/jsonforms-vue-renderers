import type { ExampleInputDescription } from '@/core/types';
import { registerExamples } from '../register';
import { handleTemplateLayoutAction } from '@chobantonov/jsonforms-vue-demo-common';
import data from './data.json';
import i18n from './i18n.json';
import schema from './schema.json';
import uischema from './uischema.json';

const templateLayoutInput: ExampleInputDescription = {
  schema,
  uischema,
  data,
  config: { jsonformsExtended: { security: { allowScriptEvaluation: true } } },
  i18n,
  onHandleAction: handleTemplateLayoutAction,
};

registerExamples([
  {
    name: 'template-layout',
    label: 'Template Layout',
    input: templateLayoutInput,
  },
]);
