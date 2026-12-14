import { useJsonForms, type useJsonFormsControl } from '@jsonforms/vue';
import { computed } from 'vue';
import { useMixedJsonDraft } from '@chobantonov/jsonforms-vue-renderer-common';
import {
  fromMonacoEditorValue,
  resolveMonacoLanguage,
  resolveMonacoOptions,
  toMonacoEditorValue,
} from '../renderers/monaco';
import { resolveMonacoDiagnosticsTarget } from '../util/monacoFormDiagnostics';
import { isMonacoJsonContent, monacoJsonContentSchema } from './jsonContent';

type ControlBinding = ReturnType<typeof useJsonFormsControl>;

export function useMonacoControl(
  control: ControlBinding['control'],
  handleChange: ControlBinding['handleChange'],
  onChange: (value: unknown) => void,
) {
  const form = useJsonForms();
  const draft = useMixedJsonDraft(control, handleChange);
  const options = computed(() => control.value.uischema.options);
  const language = computed(() =>
    draft.active.value
      ? 'json'
      : resolveMonacoLanguage(options.value, form.core?.data, control.value.schema),
  );
  const convertJson = computed(
    () => options.value?.convertJson === true && !isMonacoJsonContent(control.value.schema),
  );
  const editorSchema = computed(() => {
    if (draft.active.value) return draft.schema.value;
    if (language.value !== 'json') return undefined;
    const { schema, rootSchema } = control.value;
    return monacoJsonContentSchema(schema, rootSchema, form.core?.ajv);
  });
  const diagnosticsTarget = computed(() =>
    resolveMonacoDiagnosticsTarget(control.value, convertJson.value, draft.active.value),
  );
  const editorValue = computed(() =>
    draft.active.value
      ? draft.text.value
      : toMonacoEditorValue(control.value.data, language.value, convertJson.value),
  );

  function updateValue(value: string) {
    if (draft.active.value) return draft.update(value);
    const next = fromMonacoEditorValue(value, language.value, convertJson.value);
    if (next.valid) onChange(next.value);
  }

  return {
    language,
    editorValue,
    editorSchema,
    diagnosticsTarget,
    draftMessage: draft.message,
    monacoOptions: computed(() => resolveMonacoOptions(options.value)),
    updateValue,
  };
}
