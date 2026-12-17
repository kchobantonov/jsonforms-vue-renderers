<template>
  <Popover v-model:open="open">
    <InputAdornmentFrame family="shadcn" :options="adornments" :invalid="invalid || !!error">
      <div
        ref="field"
        class="jsonforms-shadcn-temporal-field jsonforms-shadcn-clearable-field"
        :class="{ 'jsonforms-shadcn-temporal-field-clearable': showClear }"
      >
        <Input
          :id="id"
          type="text"
          :class="inputClass"
          :disabled="disabled"
          :readonly="readonly"
          :autofocus="autofocus"
          :value="inputValue"
          v-bind="mergeProps(inputEvents, inputAttributes)"
          @input="change(($event.target as HTMLInputElement).value)"
          @focus="$emit('focus', $event)"
          @blur="$emit('blur', $event)"
        />

        <PopoverTrigger as-child>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            class="jsonforms-shadcn-temporal-trigger"
            :disabled="uneditable"
            :aria-label="triggerLabel"
          >
            <component :is="triggerIcon" aria-hidden="true" />
          </Button>
        </PopoverTrigger>

        <Button
          v-if="showClear"
          type="button"
          variant="ghost"
          size="icon-xs"
          class="jsonforms-shadcn-clear-button"
          :disabled="uneditable"
          :aria-label="translate?.('control.clearValue', 'Clear value') ?? 'Clear value'"
          @mousedown.prevent
          @click="clear"
        >
          <XIcon aria-hidden="true" />
        </Button>
      </div>
    </InputAdornmentFrame>

    <PopoverContent align="start" :side-offset="4" class="jsonforms-shadcn-temporal-popover">
      <CalendarPeriodPicker
        v-if="showCalendar && calendarView !== 'day'"
        :view="calendarView"
        :value="selectedDay"
        :min="pickerBounds.min"
        :max="pickerBounds.max"
        :disabled="uneditable"
        :locale="locale"
        :button="Button"
        :navigation-props="{ variant: 'ghost', size: 'icon' }"
        :option-props="{ variant: 'ghost', size: 'sm' }"
        :selected-props="{ variant: 'default' }"
        @select="selectDate(toDateValue($event))"
      />
      <Calendar
        v-else-if="showCalendar"
        :model-value="selectedDate"
        :default-placeholder="calendarPlaceholder"
        :min-value="calendarMin"
        :max-value="calendarMax"
        :locale="locale"
        :disabled="disabled"
        :readonly="readonly"
        @update:model-value="selectDate"
      />
      <p v-if="emptyCalendar" class="temporal-draft-error" role="status">
        {{ emptyCalendarMessage }}
      </p>

      <TimePicker
        v-if="showClock"
        :model-value="initialPickerTime"
        :reset-token="clockResetToken"
        track-draft
        :use-seconds="useSeconds"
        :views="clockViews"
        :ampm="ampm"
        :disabled="uneditable"
        @draft="selectTime"
      />

      <p v-if="pickerIssue" class="temporal-draft-error" role="status">{{ pickerIssue }}</p>

      <div v-if="showActions" class="jsonforms-shadcn-temporal-actions">
        <Button type="button" variant="outline" size="sm" @click="cancel">
          {{ cancelLabel }}
        </Button>
        <Button type="button" size="sm" :disabled="!canCommit" @click="confirm">
          {{ okLabel }}
        </Button>
      </div>
    </PopoverContent>
  </Popover>
  <p v-if="error" :id="feedbackId" class="temporal-draft-error" role="status">{{ error }}</p>
</template>

<script setup lang="ts">
import type { JsonSchema } from '@jsonforms/core';
import { useTranslator } from '@jsonforms/vue';
import {
  CalendarPeriodPicker,
  InputAdornmentFrame,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import {
  type InputAdornmentOptions,
  clockCalendarBounds,
  readClockPickerValue,
  useTemporalInputMask,
  datePickerView,
  explicitClockViews,
  formatClockPickerValue,
  isClockSelectionAllowed,
  isPickerDateAllowed,
  parseTemporalText,
  parseClockPickerDateTime,
  parseTimePickerSelection,
  retainDateTimeOccurrence,
  useClockPickerBounds,
  useDatePickerBounds,
  usePendingEdits,
  useTemporalDraft,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { getLocalTimeZone, parseDate, today, type DateValue } from '@internationalized/date';
import { CalendarClockIcon, CalendarIcon, Clock3Icon, XIcon } from '@lucide/vue';
import { computed, mergeProps, ref, shallowRef, useId, watch } from 'vue';
import { parseDateTime } from '../util';
import TimePicker from './TimePicker.vue';
import { Button } from '@jsonforms-vue-shadcn-ui/button';
import { Calendar } from '@jsonforms-vue-shadcn-ui/calendar';
import { Input } from '@jsonforms-vue-shadcn-ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@jsonforms-vue-shadcn-ui/popover';

type TemporalMode = 'date' | 'time' | 'date-time';
const props = withDefaults(
  defineProps<{
    mode: TemporalMode;
    modelValue?: unknown;
    schema?: JsonSchema;
    calendarBounds?: { min?: string; max?: string };
    path?: string;
    restrict?: boolean;
    id?: string;
    inputClass?: unknown;
    inputProps?: Record<string, unknown>;
    adornments?: InputAdornmentOptions;
    displayFormat: string;
    saveFormat: string;
    formats: string[];
    mask?: boolean;
    placeholder?: string;
    disabled?: boolean;
    readonly?: boolean;
    clearable?: boolean;
    invalid?: boolean;
    autofocus?: boolean;
    locale?: string;
    views?: unknown;
    useSeconds?: boolean;
    ampm?: boolean;
    showActions?: boolean;
    cancelLabel?: string;
    okLabel?: string;
  }>(),
  {
    disabled: false,
    readonly: false,
    clearable: true,
    invalid: false,
    autofocus: false,
    mask: true,
    locale: 'en-US',
    ampm: false,
    showActions: false,
    cancelLabel: 'Cancel',
    okLabel: 'OK',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string | undefined];
  focus: [event: FocusEvent];
  blur: [event: FocusEvent];
}>();

const open = ref(false);
const selectedDate = shallowRef<DateValue>();
const selectedDay = computed(() => selectedDate.value?.toString());
const selectedTime = ref<string>();
const initialPickerTime = ref<string>();
const clockResetToken = ref(0);
const pickerEdited = ref(false);
const calendarPlaceholder = shallowRef<DateValue>(today(getLocalTimeZone()));
const allFormats = computed(() => [props.saveFormat, props.displayFormat, ...props.formats]);
const parsedValue = computed(() => {
  if (props.mode !== 'date') return parseDateTime(props.modelValue, allFormats.value);
  return allFormats.value
    .map((format) => parseTemporalText(props.modelValue, format))
    .find(Boolean);
});
const feedbackId = useId();
const uneditable = computed(() => props.disabled || props.readonly);
const { inputValue, inputEvents, error, change, discard } = useTemporalDraft({
  value: () => props.modelValue,
  schemaFormat: () => props.schema?.format,
  displayValue: () => {
    if (parsedValue.value) return parsedValue.value.format(props.displayFormat);
    return typeof props.modelValue === 'string' || typeof props.modelValue === 'number'
      ? String(props.modelValue)
      : '';
  },
  path: () => props.path,
  editable: () => !uneditable.value,
  inputFormat: useTemporalInputMask(
    () => props.displayFormat,
    () => props.mask,
  ),
  mode: () => props.mode,
  displayFormat: () => props.displayFormat,
  saveFormat: () => props.saveFormat,
  onChange: (value) => emit('update:modelValue', value),
});
const inputAttributes = computed(() => {
  const describedBy = props.inputProps?.['aria-describedby'];
  return {
    placeholder: props.placeholder ?? props.displayFormat,
    ...props.inputProps,
    'aria-invalid': props.invalid || !!error.value,
    'aria-describedby': error.value ? `${describedBy ?? ''} ${feedbackId}`.trim() : describedBy,
  };
});
const field = ref<HTMLElement>();
const showClear = computed(() => props.clearable && !uneditable.value && inputValue.value !== '');
const triggerLabel = computed(() =>
  props.mode === 'date'
    ? 'Choose date'
    : props.mode === 'time'
      ? 'Choose time'
      : 'Choose date and time',
);
const icons = { time: Clock3Icon, date: CalendarIcon, 'date-time': CalendarClockIcon };
const triggerIcon = computed(() => icons[props.mode]);

const toDateValue = (value?: string): DateValue | undefined => {
  if (!value) return undefined;
  try {
    return parseDate(value);
  } catch {
    return undefined;
  }
};

const calendarView = computed(() => datePickerView(props.views, props.displayFormat));
const clockViews = computed(() => explicitClockViews(props.views));
const useSeconds = computed(
  () => !!clockViews.value || (props.useSeconds ?? props.displayFormat.includes('s')),
);
const pickerDate = computed(() => toDateValue(pickerValue.value?.format('YYYY-MM-DD')));
const pickerClockFormat = computed(() =>
  useSeconds.value || (props.mode === 'date-time' && calendarView.value !== 'day')
    ? 'HH:mm:ss'
    : 'HH:mm',
);
const pickerTime = computed(() => pickerValue.value?.format(pickerClockFormat.value));

const control = computed(() => ({
  schema: props.schema ?? {},
  path: props.path ?? '',
  data: props.modelValue,
}));
const options = computed(() => ({ restrict: props.restrict }));
const dateBounds = useDatePickerBounds(control, options);
const clockBounds = useClockPickerBounds(
  control,
  options,
  () => (props.mode === 'time' ? 'time' : 'date-time'),
  () => useSeconds.value,
  () => props.saveFormat,
  () => props.displayFormat,
);
const pickerOffset = computed(() => (props.mode === 'date' ? undefined : clockBounds.value.offset));
const pickerValue = computed(() =>
  readClockPickerValue(
    props.modelValue,
    props.saveFormat,
    pickerOffset.value,
    () => parsedValue.value,
  ),
);
const pickerBounds = computed(() =>
  props.mode === 'date'
    ? (props.calendarBounds ?? dateBounds.value)
    : clockCalendarBounds(clockBounds.value),
);
const calendarMin = computed(() => toDateValue(pickerBounds.value.min));
const calendarMax = computed(() => toDateValue(pickerBounds.value.max));
const emptyCalendar = computed(() => {
  if (props.mode === 'time') return false;
  if (props.mode === 'date-time') return clockBounds.value.empty;
  return (
    !!calendarMin.value && !!calendarMax.value && calendarMin.value.compare(calendarMax.value) > 0
  );
});
const translate = useTranslator(true);
const emptyCalendarMessage = computed(() => {
  const fallback = 'No dates fall within the allowed range.';
  return translate?.value('date.emptyRange', fallback) ?? fallback;
});
const showCalendar = computed(() => props.mode !== 'time' && !emptyCalendar.value);
const showClock = computed(() => props.mode !== 'date');

function setPickerDay(value: DateValue | undefined) {
  selectedDate.value = value;
  if (value) calendarPlaceholder.value = value;
}

function resetPickerSelection() {
  pickerEdited.value = false;
  setPickerDay(pickerDate.value);
  selectedTime.value = pickerTime.value;
  initialPickerTime.value = pickerTime.value;
  clockResetToken.value++;
}

watch(open, (value) => {
  if (value) resetPickerSelection();
});
watch(
  () => props.modelValue,
  () => {
    if (open.value) resetPickerSelection();
  },
);
watch(
  [
    () => props.showActions,
    () => props.ampm,
    () => props.saveFormat,
    () => clockViews.value?.join(','),
    calendarView,
    pickerClockFormat,
  ],
  () => {
    // A draft belongs to the picker mode and precision in which it was edited.
    open.value = false;
  },
);

function dateTimeSelection(date: string, time: string) {
  const offset = pickerOffset.value;
  const candidate = parseClockPickerDateTime(
    `${date}T${time}`,
    `YYYY-MM-DD[T]${pickerClockFormat.value}`,
    offset,
  );
  if (!candidate) return;
  const precise = candidate.millisecond(clockBounds.value.millisecond ?? 0);
  return formatClockPickerValue(
    offset ? precise : retainDateTimeOccurrence(precise, parsedValue.value),
    props.saveFormat,
    offset,
  );
}

function timeSelection(time: string) {
  const offset = pickerOffset.value;
  const candidate = parseTimePickerSelection(
    time,
    pickerClockFormat.value,
    clockBounds.value.millisecond ?? 0,
    offset,
  );
  return candidate && formatClockPickerValue(candidate, props.saveFormat, offset);
}

const combineSelection = () => {
  const date = selectedDay.value;
  const time = selectedTime.value;
  if (props.mode === 'date') return parseTemporalText(date, 'YYYY-MM-DD')?.format(props.saveFormat);
  if (!time) return;
  if (props.mode === 'time') return timeSelection(time);
  if (date) return dateTimeSelection(date, time);
};

const committableValue = computed(() => {
  const date = selectedDay.value;
  const time = selectedTime.value;
  const allowed =
    props.mode === 'date'
      ? !!date && isPickerDateAllowed(date, pickerBounds.value)
      : !!time && isClockSelectionAllowed(clockBounds.value, time, date, parsedValue.value);
  return allowed ? combineSelection() : undefined;
});
const canCommit = computed(() => !!committableValue.value);
const completeClockSelection = computed(
  () => !!selectedTime.value && (props.mode === 'time' || !!selectedDay.value),
);
const pickerRangeMessages = {
  time: { key: 'time.outOfRange', fallback: 'Select a time within the allowed range.' },
  'date-time': {
    key: 'dateTime.outOfRange',
    fallback: 'Select a date and time within the allowed range.',
  },
};

const pickerIssue = computed(() => {
  if (props.mode === 'date' || !open.value || canCommit.value) return '';
  const complete = completeClockSelection.value;
  if (!complete && !pickerEdited.value && !clockBounds.value.empty) return '';
  const { key, fallback } = complete
    ? pickerRangeMessages[props.mode]
    : { key: 'temporal.incompletePicker', fallback: 'Complete the picker selection.' };
  return translate?.value(key, fallback) ?? fallback;
});

const editedPickerSelection = computed(() => !uneditable.value && pickerEdited.value);
const immediateDraftPending = computed(
  () =>
    editedPickerSelection.value &&
    !props.showActions &&
    open.value &&
    (!canCommit.value || committableValue.value !== props.modelValue),
);
usePendingEdits().register({
  cancel: () => {
    open.value = false;
  },
  isPending: () => immediateDraftPending.value,
  isBlocked: () => immediateDraftPending.value && !canCommit.value,
  flush() {
    if (immediateDraftPending.value && canCommit.value) commitSelection();
  },
});

const commitSelection = () => {
  const value = committableValue.value;
  if (!editedPickerSelection.value || !value) return;
  discard();
  emit('update:modelValue', value);
};

const selectDate = (value: DateValue | undefined) => {
  if (selectedDay.value === value?.toString()) return;
  pickerEdited.value = true;
  setPickerDay(value);
  if (props.showActions) return;
  commitSelection();
  if (props.mode === 'date') open.value = false;
};

const selectTime = (value: string | undefined) => {
  pickerEdited.value = true;
  selectedTime.value =
    value?.length === 5 && pickerClockFormat.value === 'HH:mm:ss'
      ? `${value}:${selectedTime.value?.slice(6) || '00'}`
      : value;
  if (!props.showActions) commitSelection();
};

const clear = () => {
  field.value?.querySelector<HTMLInputElement>('input:not([type="hidden"])')?.focus();
  change(null);
  open.value = false;
};

const cancel = () => {
  selectedDate.value = pickerDate.value;
  selectedTime.value = pickerTime.value;
  open.value = false;
};

const confirm = () => {
  if (!canCommit.value) return;
  commitSelection();
  open.value = false;
};
watch(uneditable, (blocked) => {
  if (blocked) open.value = false;
});
</script>

<style scoped>
.jsonforms-shadcn-temporal-field {
  --temporal-clear-events: none;
}
.jsonforms-shadcn-clear-button {
  pointer-events: var(--temporal-clear-events);
}
.jsonforms-shadcn-temporal-field:is(:focus-within, :hover) {
  --temporal-clear-events: auto;
}
@media (hover: none) {
  .jsonforms-shadcn-clear-button {
    opacity: 1;
    pointer-events: auto;
  }
}
.temporal-draft-error {
  margin: 0.25rem 0 0;
  color: var(--jsonforms-shadcn-destructive, #b42318);
}
</style>
