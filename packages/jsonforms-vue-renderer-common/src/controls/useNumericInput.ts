import type { JsonFormsSubStates, JsonSchema, Translator } from '@jsonforms/core';
import { useTranslator } from '@jsonforms/vue';
import { useScopedCellId } from '../collections/useCellFeedbackDescription';
import { useTableCellLabel } from '../collections/tableCellLabel';
import { usePendingEdits } from '../interaction/pendingEdits';
import { useRetainedMixedTreeValue } from '../mixed/mixedTreeValue';
import { computed, inject, shallowRef, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue';
import { nativeInputPermissions, type NativeInputPermissions } from './controlOptions';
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
  errors?: string;
  enabled: boolean;
  readonly?: boolean;
  visible?: boolean;
  config?: { separateReadonlyFromDisabled?: boolean };
};

type NumericOptions = Readonly<Ref<{ restrict?: boolean; step?: unknown }>>;

type Draft = {
  text: string;
  issue?: keyof typeof messages;
  limit?: number;
  written?: number;
};

function draftForInput(
  text: string,
  integer: boolean,
  control: NumericControl,
  restrict: boolean,
  clearValue: number | undefined,
  retainValue: () => boolean,
): Draft {
  const parsed = parseNumericInput(text, integer);
  if (parsed.kind === 'invalid') return { text, issue: parsed.reason };
  if (parsed.kind === 'empty') {
    if (retainValue()) return { text, issue: 'incomplete' };
    return { text: clearValue === undefined ? text : String(clearValue), written: clearValue };
  }
  const violation = restrict
    ? numericBoundViolation(control.schema, parsed.value, control.data)
    : undefined;
  return { text, issue: violation?.key, limit: violation?.limit, written: parsed.value };
}

function numericIssueMessage(issue: keyof typeof messages, limit?: number, translate?: Translator) {
  const context = limit === undefined ? undefined : { limit };
  const fallback =
    limit === undefined ? messages[issue] : messages[issue].replace('{limit}', String(limit));
  const keyword = validationKeywords[issue];
  const defaultMessage = keyword
    ? (translate?.(`error.${keyword}`, fallback, context) ?? fallback)
    : fallback;
  return translate?.(`numeric.${issue}`, defaultMessage, context) ?? defaultMessage;
}

function useNumericStoredValue(control: Readonly<Ref<NumericControl>>) {
  const translate = useTranslator(true);
  const id = useScopedCellId('stored-value');
  const display = computed(() => {
    const value = control.value.data;
    if (value == null || typeof value === 'number') return;
    try {
      return JSON.stringify(value);
    } catch {
      return undefined;
    }
  });
  const label = computed(
    () => translate?.value('numeric.incompatibleValue', 'Stored value') ?? 'Stored value',
  );
  const describedBy = (...ids: unknown[]) =>
    [...ids, display.value === undefined ? undefined : id].filter(Boolean).join(' ') || undefined;
  return { id, display, label, describedBy };
}

export function useNumericInput(
  control: Readonly<Ref<NumericControl>>,
  options: NumericOptions,
  integer: MaybeRefOrGetter<boolean>,
  commit: (value: number | undefined) => void,
  clearValue: number | undefined,
) {
  const draft = shallowRef<Draft>();
  const storedValue = useNumericStoredValue(control);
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
      const current = draft.value;
      if (current && (current.issue || !Object.is(value, current.written))) {
        draft.value = undefined;
      }
    },
  );
  watch(editable, (canEdit) => {
    if (!canEdit) draft.value = undefined;
  });

  const invalidStoredInteger = computed(
    () => toValue(integer) && valueNow.value !== undefined && !Number.isInteger(valueNow.value),
  );
  const error = computed(() => {
    const current = draft.value;
    const issue = current ? current.issue : invalidStoredInteger.value ? 'integer' : undefined;
    return issue ? numericIssueMessage(issue, current?.limit, jsonforms?.i18n?.translate) : '';
  });

  usePendingEdits().register({
    isBlocked: () => editable.value && !!draft.value?.issue,
    cancel: () => {
      draft.value = undefined;
    },
  });

  function change(text: string) {
    if (!editable.value) return;
    const next = draftForInput(
      text,
      toValue(integer),
      control.value,
      options.value.restrict !== false,
      clearValue,
      retainValue,
    );
    draft.value = next;
    if (!next.issue && !Object.is(next.written, control.value.data)) commit(next.written);
  }

  const stepBy = (direction: 1 | -1) =>
    change(stepNumericText(valueNow.value ?? 0, step.value.value * direction));
  return {
    text,
    error,
    editable,
    valueNow,
    step,
    change,
    stepBy,
    clear: () => change(''),
    storedValue,
  };
}

export function useNumberControlInput(
  control: Readonly<Ref<NumericControl>>,
  options: NumericOptions,
  commit: (value: number | undefined) => void,
  clearValue: number | undefined,
  inCell: MaybeRefOrGetter<boolean> = false,
  nativeProps: MaybeRefOrGetter<NativeInputPermissions> = {},
) {
  const integer = computed(() => control.value.schema.type === 'integer');
  const permissions = computed(() => nativeInputPermissions(control.value, toValue(nativeProps)));
  const disabled = computed(() => permissions.value.disabled);
  const readonly = computed(() => permissions.value.readonly);
  const target = computed(() => ({
    ...control.value,
    enabled: !disabled.value,
    readonly: readonly.value,
  }));
  const input = useNumericInput(target, options, integer, commit, clearValue);
  const errors = computed(() => input.error.value || control.value.errors);
  const id = useScopedCellId('error');
  const cellErrorId = computed(() => (toValue(inCell) && errors.value ? id : undefined));
  const tableCellLabel = useTableCellLabel();
  const cellLabel = computed(() =>
    toValue(inCell) ? (tableCellLabel() ?? control.value.schema.title) : undefined,
  );
  return { ...input, integer, errors, cellErrorId, cellLabel, disabled, readonly };
}
