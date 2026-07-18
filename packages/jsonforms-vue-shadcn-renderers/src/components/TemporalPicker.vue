<template>
  <Popover v-model:open="open">
    <div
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
        :placeholder="placeholder ?? displayFormat"
        :aria-invalid="invalid"
        :value="inputValue"
        v-bind="inputProps"
        @input="updateFromInput(($event.target as HTMLInputElement).value)"
        @focus="$emit('focus', $event)"
        @blur="$emit('blur', $event)"
      />

      <PopoverTrigger as-child>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          class="jsonforms-shadcn-temporal-trigger"
          :disabled="disabled || readonly"
          :aria-label="triggerLabel"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <template v-if="mode === 'time'">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </template>
            <template v-else>
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M16 3v4M8 3v4M3 10h18" />
              <path v-if="mode === 'date-time'" d="M12 14v3l2 1" />
            </template>
          </svg>
        </Button>
      </PopoverTrigger>

      <Button
        v-if="showClear"
        type="button"
        variant="ghost"
        size="icon-xs"
        class="jsonforms-shadcn-clear-button"
        :disabled="disabled || readonly"
        aria-label="Clear value"
        @mousedown.prevent
        @click="clear"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </Button>
    </div>

    <PopoverContent
      align="start"
      :side-offset="4"
      class="jsonforms-shadcn-temporal-popover"
    >
      <Calendar
        v-if="mode !== 'time'"
        :model-value="selectedDate"
        :default-placeholder="calendarPlaceholder"
        :min-value="calendarMin"
        :max-value="calendarMax"
        :locale="locale"
        :disabled="disabled"
        :readonly="readonly"
        @update:model-value="selectDate"
      />

      <TimePicker
        v-if="mode !== 'date'"
        :model-value="selectedTime"
        :min="timeMin"
        :max="timeMax"
        :use-seconds="useSeconds"
        :ampm="ampm"
        :disabled="disabled || readonly"
        @update:model-value="selectTime"
      />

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
</template>

<script setup lang="ts">
import type { JsonSchema } from '@jsonforms/core';
import {
  getLocalTimeZone,
  parseDate,
  today,
  type DateValue,
} from '@internationalized/date';
import type { Dayjs } from 'dayjs';
import { computed, ref, shallowRef, watch } from 'vue';
import { parseDateTime } from '../util';
import TimePicker from './TimePicker.vue';
import { Button } from './ui/button';
import { Calendar } from './ui/calendar';
import { Input } from './ui/input';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';

type TemporalMode = 'date' | 'time' | 'date-time';
type FormatSchema = JsonSchema & {
  formatMinimum?: string;
  formatExclusiveMinimum?: string;
  formatMaximum?: string;
  formatExclusiveMaximum?: string;
};

const props = withDefaults(
  defineProps<{
    mode: TemporalMode;
    modelValue?: unknown;
    schema?: JsonSchema;
    id?: string;
    inputClass?: unknown;
    inputProps?: Record<string, unknown>;
    displayFormat: string;
    saveFormat: string;
    formats: string[];
    placeholder?: string;
    disabled?: boolean;
    readonly?: boolean;
    clearable?: boolean;
    invalid?: boolean;
    autofocus?: boolean;
    locale?: string;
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
    locale: 'en-US',
    useSeconds: false,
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
const selectedTime = ref<string>();
const calendarPlaceholder = shallowRef<DateValue>(today(getLocalTimeZone()));
const allFormats = computed(() => [props.saveFormat, props.displayFormat, ...props.formats]);
const parsedValue = computed(() => parseDateTime(props.modelValue, allFormats.value));
const inputValue = computed(() => {
  if (parsedValue.value) return parsedValue.value.format(props.displayFormat);
  return typeof props.modelValue === 'string' || typeof props.modelValue === 'number'
    ? String(props.modelValue)
    : '';
});
const showClear = computed(
  () => props.clearable && !props.disabled && !props.readonly && inputValue.value !== '',
);
const triggerLabel = computed(() =>
  props.mode === 'date'
    ? 'Choose date'
    : props.mode === 'time'
      ? 'Choose time'
      : 'Choose date and time',
);

const toDateValue = (value?: string): DateValue | undefined => {
  if (!value) return undefined;
  try {
    return parseDate(value);
  } catch {
    return undefined;
  }
};

const pickerDate = computed(() =>
  toDateValue(parsedValue.value?.format('YYYY-MM-DD')),
);
const pickerTime = computed(() =>
  parsedValue.value?.format(props.useSeconds ? 'HH:mm:ss' : 'HH:mm'),
);

const schema = computed(() => (props.schema ?? {}) as FormatSchema);
const bound = (minimum: boolean): Dayjs | undefined => {
  const inclusive = minimum ? schema.value.formatMinimum : schema.value.formatMaximum;
  const exclusive = minimum
    ? schema.value.formatExclusiveMinimum
    : schema.value.formatExclusiveMaximum;
  const parsed = parseDateTime(inclusive ?? exclusive, allFormats.value);
  if (!parsed || inclusive) return parsed;
  const unit =
    props.mode === 'date' ? 'day' : props.useSeconds ? 'second' : 'minute';
  return minimum ? parsed.add(1, unit) : parsed.subtract(1, unit);
};
const minimum = computed(() => bound(true));
const maximum = computed(() => bound(false));
const calendarMin = computed(() => toDateValue(minimum.value?.format('YYYY-MM-DD')));
const calendarMax = computed(() => toDateValue(maximum.value?.format('YYYY-MM-DD')));
const activeDate = computed(() =>
  selectedDate.value
    ? parseDateTime(selectedDate.value.toString(), ['YYYY-MM-DD'])
    : parsedValue.value,
);
const timeMin = computed(() =>
  minimum.value &&
  (props.mode === 'time' || activeDate.value?.isSame(minimum.value, 'day'))
    ? minimum.value.format(props.useSeconds ? 'HH:mm:ss' : 'HH:mm')
    : undefined,
);
const timeMax = computed(() =>
  maximum.value &&
  (props.mode === 'time' || activeDate.value?.isSame(maximum.value, 'day'))
    ? maximum.value.format(props.useSeconds ? 'HH:mm:ss' : 'HH:mm')
    : undefined,
);

watch(open, (value) => {
  if (!value) return;
  selectedDate.value = pickerDate.value;
  selectedTime.value = pickerTime.value;
  calendarPlaceholder.value = pickerDate.value ?? calendarPlaceholder.value;
});

const updateFromInput = (value: string) => {
  const parsed = parseDateTime(value, [props.displayFormat]);
  emit('update:modelValue', parsed ? parsed.format(props.saveFormat) : value || undefined);
};

const combineSelection = () => {
  if (props.mode === 'date') {
    const date = parseDateTime(selectedDate.value?.toString(), ['YYYY-MM-DD']);
    return date?.format(props.saveFormat);
  }
  if (props.mode === 'time') {
    const time = parseDateTime(
      selectedTime.value,
      [props.useSeconds ? 'HH:mm:ss' : 'HH:mm'],
    );
    return time?.format(props.saveFormat);
  }

  const date = parseDateTime(selectedDate.value?.toString(), ['YYYY-MM-DD']);
  const time = parseDateTime(
    selectedTime.value ?? (props.useSeconds ? '00:00:00' : '00:00'),
    [props.useSeconds ? 'HH:mm:ss' : 'HH:mm'],
  );
  if (!date || !time) return undefined;
  return date
    .hour(time.hour())
    .minute(time.minute())
    .second(time.second())
    .millisecond(0)
    .format(props.saveFormat);
};

const commitSelection = () => {
  const value = combineSelection();
  if (value) emit('update:modelValue', value);
};

const selectDate = (value: DateValue | undefined) => {
  selectedDate.value = value;
  if (value) calendarPlaceholder.value = value;
  if (props.showActions) return;
  commitSelection();
  if (props.mode === 'date') open.value = false;
};

const selectTime = (value: string) => {
  selectedTime.value = value;
  if (!props.showActions) commitSelection();
};

const canCommit = computed(() =>
  props.mode === 'date'
    ? !!selectedDate.value
    : props.mode === 'time'
      ? !!selectedTime.value
      : !!selectedDate.value && !!selectedTime.value,
);

const clear = () => {
  emit('update:modelValue', undefined);
  open.value = false;
};

const cancel = () => {
  selectedDate.value = pickerDate.value;
  selectedTime.value = pickerTime.value;
  open.value = false;
};

const confirm = () => {
  commitSelection();
  open.value = false;
};
</script>
