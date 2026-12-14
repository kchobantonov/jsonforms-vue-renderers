import type { JsonFormsSubStates, JsonSchema } from '@jsonforms/core';
import { usePendingEdits } from '../interaction/pendingEdits';
import { useRetainedMixedTreeValue } from '../mixed/mixedTreeValue';
import { computed, inject, shallowRef, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue';
import {
  numericBoundViolation,
  numericStep,
  parseNumericInput,
  stepNumericText,
} from './numericPolicy';

const messages = {
  incomplete: 'Enter a complete number.',
  integer: 'Enter a whole number.',
  precision: 'This number cannot be represented without losing precision.',
  finite: 'Enter a finite number.',
  minimum: 'Enter a value of at least {limit}.',
  maximum: 'Enter a value no greater than {limit}.',
  exclusiveMinimum: 'Enter a value greater than {limit}.',
  exclusiveMaximum: 'Enter a value less than {limit}.',
};

const validationKeywords: Partial<Record<keyof typeof messages, string>> = {
  integer: 'type',
  minimum: 'minimum',
  maximum: 'maximum',
  exclusiveMinimum: 'exclusiveMinimum',
  exclusiveMaximum: 'exclusiveMaximum',
};

type NumericControl = {
  path: string;
  data: unknown;
  schema: JsonSchema;
  enabled: boolean;
  readonly?: boolean;
  visible?: boolean;
};

type Draft = {
  text: string;
  issue: keyof typeof messages | undefined;
  limit?: number;
  written?: unknown;
  committed: boolean;
};

export function useNumericInput(
  control: Readonly<Ref<NumericControl>>,
  options: Readonly<Ref<{ restrict?: boolean; step?: unknown }>>,
  integer: MaybeRefOrGetter<boolean>,
  commit: (value: number | undefined) => void,
  clearValue: number | undefined,
) {
  const draft = shallowRef<Draft>();
  const retainValue = useRetainedMixedTreeValue(() => control.value.path);
  const jsonforms = inject<JsonFormsSubStates | undefined>('jsonforms', undefined);
  const step = computed(() =>
    numericStep(control.value.schema, options.value.step, toValue(integer)),
  );
  const editable = computed(
    () => control.value.enabled && !control.value.readonly && control.value.visible !== false,
  );
  const text = computed(() => draft.value?.text ?? String(control.value.data ?? ''));
  const valueNow = computed(() =>
    typeof control.value.data === 'number' && Number.isFinite(control.value.data)
      ? control.value.data
      : undefined,
  );

  watch([() => control.value.path, () => toValue(integer)], () => {
    draft.value = undefined;
  });
  watch(
    () => control.value.data,
    (value) => {
      if (!draft.value?.committed || !Object.is(value, draft.value.written)) {
        draft.value = undefined;
      }
    },
  );
  watch(editable, (canEdit) => {
    if (!canEdit) draft.value = undefined;
  });

  const error = computed(() => {
    const invalidInteger =
      toValue(integer) && valueNow.value !== undefined && !Number.isInteger(valueNow.value);
    const issue = draft.value ? draft.value.issue : invalidInteger ? 'integer' : undefined;
    if (!issue) return '';
    const limit = draft.value?.limit;
    const context = limit === undefined ? undefined : { limit };
    const fallback =
      limit === undefined ? messages[issue] : messages[issue].replace('{limit}', String(limit));
    const keyword = validationKeywords[issue];
    const translate = jsonforms?.i18n?.translate;
    const defaultMessage = keyword
      ? (translate?.(`error.${keyword}`, fallback, context) ?? fallback)
      : fallback;
    return translate?.(`numeric.${issue}`, defaultMessage, context) ?? defaultMessage;
  });

  usePendingEdits().register({
    isBlocked: () => editable.value && !!error.value,
    cancel: () => {
      draft.value = undefined;
    },
  });

  function change(text: string) {
    if (!editable.value) return;
    const parsed = parseNumericInput(text, toValue(integer));
    const violation =
      parsed.kind === 'value' && options.value.restrict !== false
        ? numericBoundViolation(control.value.schema, parsed.value, control.value.data)
        : undefined;
    const emptyDraft = parsed.kind === 'empty' && retainValue();
    const issue = emptyDraft
      ? 'incomplete'
      : parsed.kind === 'invalid'
        ? parsed.reason
        : violation?.key;
    const written = parsed.kind === 'value' ? parsed.value : emptyDraft ? undefined : clearValue;
    draft.value = {
      text: parsed.kind === 'empty' && written !== undefined ? String(written) : text,
      issue,
      limit: violation?.limit,
      written,
      committed: !issue,
    };
    if (!issue && !Object.is(written, control.value.data)) commit(written);
  }

  const stepBy = (direction: 1 | -1) =>
    change(stepNumericText(valueNow.value ?? 0, step.value.value * direction));
  return { text, error, editable, valueNow, step, change, stepBy, clear: () => change('') };
}
