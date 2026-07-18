<template>
  <CalendarRoot
    v-slot="{ date, grid, weekDays }"
    :model-value="modelValue"
    :placeholder="placeholder"
    :default-placeholder="defaultPlaceholder"
    :min-value="minValue"
    :max-value="maxValue"
    :locale="locale"
    :disabled="disabled"
    :readonly="readonly"
    :initial-focus="initialFocus"
    :fixed-weeks="fixedWeeks"
    class="jsonforms-shadcn-calendar"
    @update:model-value="updateModelValue"
    @update:placeholder="updatePlaceholder"
  >
    <CalendarHeader class="jsonforms-shadcn-calendar-header">
      <CalendarPrev
        class="jsonforms-shadcn-calendar-nav-button"
        aria-label="Previous month"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m15 18-6-6 6-6" />
        </svg>
      </CalendarPrev>

      <div class="jsonforms-shadcn-calendar-caption">
        <NativeSelect
          class="jsonforms-shadcn-calendar-select"
          :value="date.month"
          aria-label="Month"
          :disabled="disabled || readonly"
          @change="setPlaceholderPart(date, 'month', $event)"
        >
          <option v-for="month in months" :key="month.value" :value="month.value">
            {{ month.label }}
          </option>
        </NativeSelect>
        <NativeSelect
          class="jsonforms-shadcn-calendar-select"
          :value="date.year"
          aria-label="Year"
          :disabled="disabled || readonly"
          @change="setPlaceholderPart(date, 'year', $event)"
        >
          <option v-for="year in years" :key="year" :value="year">
            {{ year }}
          </option>
        </NativeSelect>
      </div>

      <CalendarNext
        class="jsonforms-shadcn-calendar-nav-button"
        aria-label="Next month"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m9 18 6-6-6-6" />
        </svg>
      </CalendarNext>
    </CalendarHeader>

    <div class="jsonforms-shadcn-calendar-months">
      <CalendarGrid
        v-for="month in grid"
        :key="month.value.toString()"
        class="jsonforms-shadcn-calendar-grid"
      >
        <CalendarGridHead>
          <CalendarGridRow>
            <CalendarHeadCell
              v-for="weekDay in weekDays"
              :key="weekDay"
              class="jsonforms-shadcn-calendar-head-cell"
            >
              {{ weekDay }}
            </CalendarHeadCell>
          </CalendarGridRow>
        </CalendarGridHead>
        <CalendarGridBody>
          <CalendarGridRow
            v-for="(weekDates, weekIndex) in month.rows"
            :key="`week-${weekIndex}`"
          >
            <CalendarCell
              v-for="day in weekDates"
              :key="day.toString()"
              :date="day"
              class="jsonforms-shadcn-calendar-cell"
            >
              <CalendarCellTrigger
                :day="day"
                :month="month.value"
                class="jsonforms-shadcn-calendar-day"
              >
                {{ day.day }}
              </CalendarCellTrigger>
            </CalendarCell>
          </CalendarGridRow>
        </CalendarGridBody>
      </CalendarGrid>
    </div>
  </CalendarRoot>
</template>

<script setup lang="ts">
import { CalendarDate, getLocalTimeZone, today, type DateValue } from '@internationalized/date';
import {
  CalendarCell,
  CalendarCellTrigger,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHead,
  CalendarGridRow,
  CalendarHeadCell,
  CalendarHeader,
  CalendarNext,
  CalendarPrev,
  CalendarRoot,
} from 'reka-ui';
import { computed, shallowRef, watch } from 'vue';
import { NativeSelect } from '../native-select';

const props = withDefaults(
  defineProps<{
    modelValue?: DateValue;
    defaultPlaceholder?: DateValue;
    minValue?: DateValue;
    maxValue?: DateValue;
    locale?: string;
    disabled?: boolean;
    readonly?: boolean;
    initialFocus?: boolean;
    fixedWeeks?: boolean;
  }>(),
  {
    locale: 'en-US',
    disabled: false,
    readonly: false,
    initialFocus: true,
    fixedWeeks: true,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: DateValue | undefined];
}>();

const placeholder = shallowRef<DateValue>(
  props.modelValue ?? props.defaultPlaceholder ?? today(getLocalTimeZone()),
);

watch(
  () => props.modelValue,
  (value) => {
    if (value) placeholder.value = value;
  },
);

const months = computed(() =>
  Array.from({ length: 12 }, (_, index) => ({
    value: index + 1,
    label: new Intl.DateTimeFormat(props.locale, { month: 'short' }).format(
      new Date(2000, index, 1),
    ),
  })),
);

const years = computed(() => {
  const currentYear = today(getLocalTimeZone()).year;
  const first = props.minValue?.year ?? currentYear - 100;
  const last = props.maxValue?.year ?? currentYear + 100;
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => first + index);
});

const updateModelValue = (value: DateValue | undefined) => {
  if (value) placeholder.value = value;
  emit('update:modelValue', value);
};

const updatePlaceholder = (value: DateValue) => {
  placeholder.value = value;
};

const setPlaceholderPart = (
  date: DateValue,
  part: 'month' | 'year',
  event: Event,
) => {
  const value = Number((event.target as HTMLSelectElement).value);
  const year = part === 'year' ? value : date.year;
  const month = part === 'month' ? value : date.month;
  placeholder.value = new CalendarDate(year, month, 1);
};
</script>
