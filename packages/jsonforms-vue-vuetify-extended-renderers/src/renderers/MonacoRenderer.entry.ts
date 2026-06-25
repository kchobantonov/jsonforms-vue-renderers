import {
  and,
  isStringControl,
  optionIs,
  or,
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from '@jsonforms/core';
import { hasStringValueOption } from '@chobantonov/jsonforms-vue-extended-renderers';

import monacoRenderer from './MonacoRenderer.vue';

export const entry: JsonFormsRendererRegistryEntry = {
  renderer: monacoRenderer,
  tester: rankWith(
    3,
    and(
      optionIs('format', 'code'),
      or(
        and(
          isStringControl,
          or(
            hasStringValueOption('language'),
            hasStringValueOption(':language'),
          ),
        ),
        // if the language is set to 'json' we can use the monaco editor for any type
        and(
          and(uiTypeIs('Control')),
          optionIs('language', 'json'),
          optionIs('convertJson', true),
        ),
      ),
    ),
  ),
};
