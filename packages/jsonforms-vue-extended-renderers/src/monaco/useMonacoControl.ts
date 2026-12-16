import { useJsonForms, type useJsonFormsControl } from '@jsonforms/vue';
import { computed, type ComputedRef } from 'vue';
import {
  isControlEditable,
  isReadonlyInputDisabled,
  mergeAppliedOptions,
  useDeferredChange,
  useMixedJsonDraft,
  watchUnsupportedInputAdornments,
} from '@chobantonov/jsonforms-vue-renderer-common';
import {
  resolveMonacoLanguage,
  resolveMonacoOptions,
  toMonacoEditorValue,
} from '../renderers/monaco';
import { resolveMonacoDiagnosticsTarget } from '../util/monacoFormDiagnostics';
import { isMonacoJsonContent, monacoJsonContentSchema } from './jsonContent';

type ControlBinding = ReturnType<typeof useJsonFormsControl>;

export function useMonacoField<Wrapper extends { errors?: string }>(
  binding: Pick<ControlBinding, 'control' | 'handleChange'> & {
    controlWrapper: ComputedRef<Wrapper>;
    onChange: (value: unknown) => void;
  },
) {
  const editor = useMonacoControl(binding.control, binding.handleChange, binding.onChange);
  const editorWrapper = computed(() => ({
    ...binding.controlWrapper.value,
    errors: editor.draftMessage.value || binding.controlWrapper.value.errors,
  }));
  return { ...editor, editorWrapper };
}

export function useMonacoControl(
  control: ControlBinding['control'],
  handleChange: ControlBinding['handleChange'],
  onChange: (value: unknown) => void,
  debounceWait?: number,
) {
  const form = useJsonForms();
  const inputDisabled = computed(() => isReadonlyInputDisabled(control.value));
  const options = computed(() => control.value.uischema.options);
  watchUnsupportedInputAdornments(
    () =>
      control.value.visible ? mergeAppliedOptions(control.value.config, options.value) : undefined,
    () => control.value.path,
  );
  const monacoOptions = computed(() => resolveMonacoOptions(options.value));
  const editorControl = computed(() => ({
    ...control.value,
    readonly: control.value.readonly || monacoOptions.value.options?.readOnly === true,
  }));
  const requestedLanguage = computed(() =>
    resolveMonacoLanguage(options.value, form.core?.data, control.value.schema),
  );
  const convertJson = computed(
    () =>
      requestedLanguage.value === 'json' &&
      options.value?.convertJson === true &&
      !isMonacoJsonContent(control.value.schema),
  );
  const draft = useMixedJsonDraft(editorControl, handleChange, () => convertJson.value);
  const textTarget = computed(() => ({
    ...editorControl.value,
    enabled: editorControl.value.enabled && !draft.active.value,
  }));
  const { change, flush, pendingValue } = useDeferredChange(
    textTarget,
    (_path, value) => onChange(value),
    debounceWait,
  );
  const language = computed(() => (draft.mixed.value ? 'json' : requestedLanguage.value));
  const editorSchema = computed(() => {
    if (draft.mixed.value) return draft.schema.value;
    if (language.value !== 'json') return undefined;
    const { schema, rootSchema } = control.value;
    return monacoJsonContentSchema(schema, rootSchema, form.core?.ajv);
  });
  const diagnosticsTarget = computed(() =>
    resolveMonacoDiagnosticsTarget(control.value, convertJson.value, draft.mixed.value),
  );
  const editorValue = computed(() =>
    draft.active.value
      ? draft.text.value
      : typeof pendingValue.value === 'string'
        ? pendingValue.value
        : toMonacoEditorValue(control.value.data, language.value, false),
  );

  function updateValue(value: string) {
    if (!editorControl.value.visible || !isControlEditable(editorControl.value)) return;
    if (draft.active.value) return draft.update(value);
    change?.(control.value.path, value || undefined, value);
  }

  const inputProps = computed(() => ({
    ...monacoOptions.value,
    modelValue: editorValue.value,
    language: language.value,
    disabled: inputDisabled.value,
    readonly: control.value.readonly,
    jsonSchema: editorSchema.value,
    diagnosticsTarget: diagnosticsTarget.value,
  }));

  return {
    language,
    editorValue,
    editorSchema,
    diagnosticsTarget,
    inputDisabled,
    inputProps,
    flush,
    draftMessage: draft.message,
    monacoOptions,
    updateValue,
  };
}
