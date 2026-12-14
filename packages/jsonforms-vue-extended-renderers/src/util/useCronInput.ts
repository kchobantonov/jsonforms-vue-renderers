import { useJsonForms, useTranslator } from '@jsonforms/vue';
import { computed, ref, watch, type Ref } from 'vue';
import {
  CRON_FIELDS,
  NOTHING_CHOSEN,
  cronProblem,
  fieldsForPeriod,
  joinCron,
  periodOf,
  sameExpression,
  splitCron,
  standDown,
  withTimeDefaults,
  type CronField,
  type CronPeriod,
} from '../core/cron';
import { useDeferredChange, usePendingEdits } from '@chobantonov/jsonforms-vue-renderer-common';

type CronTarget = {
  path: string;
  data?: unknown;
  schema?: unknown;
  enabled: boolean;
  readonly: boolean;
  visible?: boolean;
};

const errors = {
  sixFields: 'Enter six fields: second, minute, hour, day of month, month, and day of week.',
  second: 'Invalid second field.',
  minute: 'Invalid minute field.',
  hour: 'Invalid hour field.',
  dayOfMonth: 'Invalid day of month field.',
  month: 'Invalid month field.',
  dayOfWeek: 'Invalid day of week field.',
};

export function useCronInput(
  control: Readonly<Ref<CronTarget>>,
  options: Readonly<
    Ref<{ showActions?: boolean; clearable?: boolean; okLabel?: string; cancelLabel?: string }>
  >,
  commit: (value: string | undefined) => void,
) {
  const translate = useTranslator();
  const form = useJsonForms();
  const data = computed(() => control.value.data);
  const editable = computed(
    () => control.value.enabled && !control.value.readonly && control.value.visible !== false,
  );
  let written: { value: string | undefined } | undefined;
  const input = useDeferredChange(
    control,
    (_, value) => write(typeof value === 'string' ? value : undefined),
    300,
  );
  const text = computed(() => String(input.pendingValue.value ?? data.value ?? ''));
  const open = ref(false);
  const draft = ref('');
  const period = ref<CronPeriod>();
  const fields = computed(() => splitCron(draft.value) ?? NOTHING_CHOSEN);
  const shownFields = computed(() => (period.value ? fieldsForPeriod(period.value) : []));
  const showActions = computed(() => options.value.showActions !== false);
  const canClear = computed(
    () => editable.value && options.value.clearable !== false && !!text.value,
  );
  const pickerError = computed(() => (draft.value.trim() ? message(cronProblem(draft.value)) : ''));
  const error = computed(() => {
    const mode = form.core?.validationMode;
    return mode === 'NoValidation' || mode === 'ValidateAndHide' || !text.value.trim()
      ? ''
      : message(cronProblem(text.value));
  });
  const pickerLabel = computed(() => translate.value('cron.choose', 'Choose a schedule'));
  const clearLabel = computed(() => translate.value('control.clearValue', 'Clear value'));
  const applyLabel = computed(() =>
    translate.value(options.value.okLabel ?? 'cron.ok', options.value.okLabel ?? 'Apply'),
  );
  const cancelLabel = computed(() =>
    translate.value(
      options.value.cancelLabel ?? 'cron.cancel',
      options.value.cancelLabel ?? 'Cancel',
    ),
  );
  let touched = false;

  function message(problem: ReturnType<typeof cronProblem>) {
    return problem ? translate.value(`cron.error.${problem}`, errors[problem]) : '';
  }

  function write(value: string | undefined) {
    if (Object.is(data.value, value)) return;
    written = { value };
    commit(value);
  }

  function close() {
    open.value = false;
  }

  watch([() => control.value.path, () => control.value.schema, editable], close, { flush: 'sync' });
  watch(
    data,
    (next) => {
      if (!written || !Object.is(next, written.value)) close();
      written = undefined;
    },
    { flush: 'sync' },
  );
  usePendingEdits(form).register({ cancel: close });

  function toggle(next: boolean) {
    if (!next) return close();
    if (!editable.value || open.value) return;
    draft.value = text.value;
    const parsed = splitCron(draft.value);
    period.value = parsed ? periodOf(parsed) : undefined;
    touched = false;
    input.flush();
    open.value = true;
  }

  function change(value: string | null) {
    if (editable.value) input.change?.(control.value.path, value || undefined, value ?? '');
  }

  function clear() {
    if (!canClear.value) return;
    close();
    change('');
  }

  function commitDraft() {
    if (!touched || !editable.value || !open.value) return;
    if (!sameExpression(draft.value, text.value)) write(draft.value || undefined);
  }

  function update(value: string) {
    if (!editable.value || !open.value || value === draft.value) return;
    touched = true;
    draft.value = value;
    if (!showActions.value) commitDraft();
  }

  function changeExpression(value: string) {
    if (!editable.value || !open.value) return;
    const parsed = splitCron(value);
    if (parsed) period.value = periodOf(parsed);
    else if (!value) period.value = undefined;
    update(value);
  }

  function changePeriod(next: CronPeriod) {
    if (!editable.value || !open.value || next === period.value) return;
    period.value = next;
    const parsed = splitCron(draft.value);
    if (parsed && !pickerError.value) update(joinCron(standDown(parsed, next)));
  }

  function changeField(field: CronField, value: string) {
    const next = [...fields.value];
    const fieldIndex = CRON_FIELDS.indexOf(field);
    const selected = value.trim() || '*';
    if (next[fieldIndex] === selected) return;
    next[fieldIndex] = selected;
    update(joinCron(selected === '*' || selected === '?' ? next : withTimeDefaults(next, field)));
  }

  function apply() {
    if (!editable.value || pickerError.value) return;
    commitDraft();
    close();
  }

  return {
    text,
    open,
    draft,
    period,
    fields,
    shownFields,
    showActions,
    editable,
    canClear,
    pickerError,
    error,
    pickerLabel,
    clearLabel,
    applyLabel,
    cancelLabel,
    flush: input.flush,
    toggle,
    change,
    clear,
    changeExpression,
    changeField,
    changePeriod,
    apply,
  };
}
