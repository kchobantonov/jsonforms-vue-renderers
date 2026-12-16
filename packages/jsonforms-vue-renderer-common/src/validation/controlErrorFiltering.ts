import {
  errorAt,
  getCombinedErrorMessage,
  getErrorTranslator,
  getTranslator,
  type ControlElement,
  type JsonFormsCore,
  type JsonFormsSubStates,
  type JsonSchema,
} from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import { computed, watch, type Ref } from 'vue';

interface FilterableControl {
  errors: string;
  path: string;
  schema: JsonSchema;
  uischema: ControlElement;
  config: Record<string, unknown> | undefined;
}

function suppressedKeywords(
  config: Record<string, unknown> = {},
  options: Record<string, unknown> = {},
) {
  const enabled = options.enableFilterErrorsBeforeTouch ?? config.enableFilterErrorsBeforeTouch;
  if (enabled !== true) return;
  const keywords = options.filterErrorKeywordsBeforeTouch ?? config.filterErrorKeywordsBeforeTouch;
  return Array.isArray(keywords) ? keywords : [];
}

function filteredMessage(
  { errors, path, schema, uischema }: FilterableControl,
  core: JsonFormsCore,
  jsonforms: JsonFormsSubStates,
  keywords: unknown[],
) {
  if (!errors) return errors;
  const atControl = errorAt(path, schema)(core);
  const display = atControl.filter(({ keyword }) => !keywords.includes(keyword));
  if (display.length === atControl.length) return errors;
  const state = { jsonforms };
  return getCombinedErrorMessage(
    display,
    getErrorTranslator()(state),
    getTranslator()(state),
    schema,
    uischema,
    path,
  );
}

export function useControlErrorFiltering(
  control: Readonly<Ref<FilterableControl>>,
  touched: Ref<boolean>,
) {
  const jsonforms = useJsonForms(true);
  watch(
    () => control.value.path,
    () => (touched.value = false),
    { flush: 'sync' },
  );
  return computed(() => {
    const { errors, config, uischema } = control.value;
    if (touched.value || !jsonforms?.core) return errors;
    const keywords = suppressedKeywords(config, uischema.options);
    if (!keywords) return errors;
    return keywords.length
      ? filteredMessage(control.value, jsonforms.core, jsonforms, keywords)
      : '';
  });
}
