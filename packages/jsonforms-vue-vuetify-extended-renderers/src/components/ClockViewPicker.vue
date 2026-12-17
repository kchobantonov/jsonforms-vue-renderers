<template>
  <VTimePicker
    v-if="!columns"
    v-bind="{ ...$attrs, ...bounds }"
    :model-value="modelValue"
    :format="format"
    :disabled="disabled"
    :readonly="readonly"
    :aria-describedby="nativeIssueReference()"
    @update:model-value="selectNative"
    @update:minute="finish(() => emit('update:minute', $event))"
    @update:second="finish(() => emit('update:second', $event))"
  >
    <template v-if="hasActions" #actions>
      <VAlert v-bind="feedback" />
      <slot name="actions" />
    </template>
  </VTimePicker>
  <VCard v-else :style="$attrs.style" :class="$attrs.class">
    <VCardTitle v-if="$attrs.title">{{ $attrs.title }}</VCardTitle>
    <div class="d-flex align-center ga-2 pa-3">
      <VTextField
        v-for="field in fields"
        :key="field.column"
        :label="field.label"
        :model-value="field.value"
        type="number"
        :min="field.min"
        :max="field.max"
        step="1"
        density="compact"
        hide-details
        :disabled="disabled"
        :readonly="readonly"
        :aria-invalid="field.invalid"
        :aria-describedby="issueReference"
        @update:model-value="remember(field.column, $event)"
        @change="select(field.column, $event)"
      />
      <VSelect
        v-if="showPeriod"
        :label="translate('time.period', 'Period')"
        :items="['AM', 'PM']"
        :model-value="period"
        density="compact"
        hide-details
        :disabled="disabled"
        :readonly="readonly"
        :aria-describedby="issueReference"
        @update:model-value="setPeriod"
      />
    </div>
    <VAlert v-bind="feedback" />
    <VCardActions v-if="$slots.actions" class="justify-end">
      <slot name="actions" />
    </VCardActions>
  </VCard>
</template>

<script setup lang="ts">
import { usePendingEdits, type ClockView } from '@chobantonov/jsonforms-vue-renderer-common';
import { useTranslator } from '@jsonforms/vue';
import {
  computed,
  inject,
  nextTick,
  onScopeDispose,
  reactive,
  ref,
  useAttrs,
  useId,
  useSlots,
  watch,
} from 'vue';
import {
  VAlert,
  VCard,
  VCardActions,
  VCardTitle,
  VSelect,
  VTextField,
  VTimePicker,
} from 'vuetify/components';
import { clockCanFinishKey, clockDraftKey, clockViewsKey } from '../util/clockViews';
import { readClockParts, vuetifyClockAllows, type VuetifyClockRules } from '../util/clockPicker';

defineOptions({ inheritAttrs: false });

const props = defineProps<
  VuetifyClockRules & {
    views?: ClockView[];
    modelValue?: string | null;
    format?: 'ampm' | '24hr';
    disabled?: boolean;
    readonly?: boolean;
    min?: string;
    max?: string;
  }
>();
const emit = defineEmits<{
  'update:modelValue': [value: string | null];
  'update:minute': [value: number];
  'update:second': [value: number];
}>();

const canFinish = inject(clockCanFinishKey, undefined);
const inherited = inject(clockViewsKey, undefined);
const attrs = useAttrs();
const slots = useSlots();
const columns = computed(() => props.views ?? inherited?.value);
const t = useTranslator(true);
const translate = (key: string, fallback: string) => t?.value(key, fallback) ?? fallback;
const labels = computed(() => ({
  hours: translate('time.hours', 'Hours'),
  minutes: translate('time.minutes', 'Minutes'),
  seconds: translate('time.seconds', 'Seconds'),
}));
const isAmPm = computed(() => props.format === 'ampm');
const candidate = ref<string>();
const awaitingSelection = ref(false);
const outOfRange = computed(
  () => candidate.value !== undefined && !vuetifyClockAllows(candidate.value, props),
);
const drafts = reactive<Partial<Record<ClockView, { text: string; invalid: boolean }>>>({});
const hasUnfinishedPart = computed(() => Object.keys(drafts).length > 0);
const editable = computed(() => !props.disabled && !props.readonly);
const unresolved = computed(
  () => hasUnfinishedPart.value || outOfRange.value || awaitingSelection.value,
);
const pending = computed(() => editable.value && unresolved.value);
const pickerDraft = inject(clockDraftKey, undefined);
const issueId = useId();
const issue = computed(() => {
  if (Object.values(drafts).some((part) => part.invalid)) {
    return translate('time.invalidComponent', 'Enter a whole number within the allowed range.');
  }
  if (outOfRange.value)
    return translate('time.outOfRange', 'Select a time within the allowed range.');
  if (awaitingSelection.value)
    return translate('time.reselect', 'Choose a time again to confirm the edit.');
});
const hasActions = computed(() => !!issue.value || !!slots.actions);
const issueReference = computed(() => (issue.value ? issueId : undefined));
const feedback = computed(() => ({
  id: issueId,
  modelValue: !!issue.value,
  text: issue.value,
  type: 'error' as const,
  density: 'compact' as const,
  variant: 'text' as const,
  role: 'status',
}));

function nativeIssueReference() {
  return issueReference.value ?? attrs['aria-describedby'];
}
const parts = reactive({ hours: 0, minutes: 0, seconds: 0 });
const bounds = computed(() => ({
  min: props.min,
  max: props.max,
  allowedHours: props.allowedHours,
  allowedMinutes: props.allowedMinutes,
  allowedSeconds: props.allowedSeconds,
}));
const displayHour = computed(() => (isAmPm.value ? parts.hours % 12 || 12 : parts.hours));
const showPeriod = computed(() => isAmPm.value && columns.value?.includes('hours'));
const period = computed(() => (parts.hours < 12 ? 'AM' : 'PM'));
const fields = computed(() =>
  columns.value?.map((column) => {
    const bounds =
      column === 'hours'
        ? { value: displayHour.value, min: isAmPm.value ? 1 : 0, max: isAmPm.value ? 12 : 23 }
        : { value: parts[column], min: 0, max: 59 };
    const draft = drafts[column];
    return {
      ...bounds,
      column,
      label: labels.value[column],
      value: draft?.text ?? bounds.value,
      invalid: !!draft?.invalid || outOfRange.value,
    };
  }),
);
function reset(keepCandidate = false) {
  Object.assign(parts, readClockParts(props.modelValue ?? ''));
  for (const column of Object.keys(parts) as ClockView[]) delete drafts[column];
  if (!keepCandidate) candidate.value = undefined;
  awaitingSelection.value = false;
}

watch(
  () => props.modelValue,
  (value) => reset(!!pickerDraft?.staged.value && value === candidate.value),
  { immediate: true },
);
watch(
  [
    () => props.disabled,
    () => props.readonly,
    () => columns.value?.join(','),
    () => pickerDraft?.staged.value,
  ],
  () => reset(),
);
if (pickerDraft) {
  watch(pending, (value) => (pickerDraft.pending.value = value), { flush: 'sync' });
  onScopeDispose(() => (pickerDraft.pending.value = false));
}
usePendingEdits().register({ cancel: () => reset(), isBlocked: () => pending.value });

function finish(notify: () => void) {
  if (pending.value) return;
  if (!canFinish) notify();
  else
    void nextTick(() => {
      if (canFinish.value) notify();
    });
}

function selectNative(value: string | null) {
  candidate.value = value ?? undefined;
  awaitingSelection.value = outOfRange.value;
  if (awaitingSelection.value) return;
  emit('update:modelValue', value);
  if (!pickerDraft?.staged.value) candidate.value = undefined;
}

function commit(column: ClockView) {
  if (!editable.value || hasUnfinishedPart.value) return;
  const value = [parts.hours, parts.minutes, parts.seconds]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
  selectNative(value);
  const visible = columns.value ?? [];
  if (column === visible[visible.length - 1]) finish(() => emit('update:second', parts.seconds));
}

function remember(column: ClockView, value: string | number | null) {
  drafts[column] = { text: String(value ?? ''), invalid: false };
}

function select(column: ClockView, event: Event) {
  const input = event.target as HTMLInputElement;
  if (!input.validity.valid || input.value === '') {
    drafts[column] = { text: input.value, invalid: true };
    return;
  }
  delete drafts[column];
  const value = Number(input.value);
  parts[column] =
    column === 'hours' && isAmPm.value ? (value % 12) + (parts.hours >= 12 ? 12 : 0) : value;
  commit(column);
}

function setPeriod(period: string) {
  parts.hours = (parts.hours % 12) + (period === 'PM' ? 12 : 0);
  commit('hours');
}
</script>
