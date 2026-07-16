<template>
  <DatePickerRoot
    :id="id"
    :model-value="modelValue"
    :disabled="disabled"
    :readonly="readonly"
    :required="required"
    :granularity="includeTime ? 'second' : 'day'"
    :hour-cycle="hourCycle"
    :close-on-select="!includeTime"
    v-bind="rootProps"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <DatePickerField v-slot="{ segments }">
      <div
        ref="dateFieldElement"
        class="jsonforms-reka-date-field"
        :aria-invalid="invalid ? 'true' : undefined"
        @focusin="$emit('focus')"
        @focusout="$emit('blur')"
      >
        <DatePickerInput
          v-for="(segment, index) in segments"
          :key="`${segment.part}-${index}`"
          :part="segment.part"
          class="jsonforms-reka-date-segment"
          :class="{ 'jsonforms-reka-date-literal': segment.part === 'literal' }"
        >
          {{ segment.value }}
        </DatePickerInput>
        <DatePickerTrigger
          class="jsonforms-reka-date-trigger"
          :aria-label="calendarLabel"
          :title="calendarLabel"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Z" />
          </svg>
        </DatePickerTrigger>
      </div>
    </DatePickerField>

    <DatePickerContent
      class="jsonforms-reka-date-popover"
      :portal="{ disabled: true }"
      :reference="dateFieldElement"
      :side-offset="6"
      align="start"
    >
      <DatePickerCalendar v-slot="{ weekDays, grid }" class="jsonforms-reka-calendar">
        <DatePickerHeader class="jsonforms-reka-calendar-header">
          <DatePickerPrev class="jsonforms-reka-calendar-nav" aria-label="Previous month">
            <span aria-hidden="true">‹</span>
          </DatePickerPrev>
          <DatePickerHeading class="jsonforms-reka-calendar-heading" />
          <DatePickerNext class="jsonforms-reka-calendar-nav" aria-label="Next month">
            <span aria-hidden="true">›</span>
          </DatePickerNext>
        </DatePickerHeader>

        <DatePickerGrid
          v-for="month in grid"
          :key="month.value.toString()"
          class="jsonforms-reka-calendar-grid"
        >
          <DatePickerGridHead>
            <DatePickerGridRow>
              <DatePickerHeadCell
                v-for="day in weekDays"
                :key="day"
                class="jsonforms-reka-calendar-head-cell"
              >
                {{ day }}
              </DatePickerHeadCell>
            </DatePickerGridRow>
          </DatePickerGridHead>
          <DatePickerGridBody>
            <DatePickerGridRow v-for="(weekDates, index) in month.rows" :key="`week-${index}`">
              <DatePickerCell
                v-for="date in weekDates"
                :key="date.toString()"
                :date="date"
                class="jsonforms-reka-calendar-cell"
              >
                <DatePickerCellTrigger
                  :day="date"
                  :month="month.value"
                  class="jsonforms-reka-calendar-cell-trigger"
                />
              </DatePickerCell>
            </DatePickerGridRow>
          </DatePickerGridBody>
        </DatePickerGrid>
      </DatePickerCalendar>
    </DatePickerContent>
  </DatePickerRoot>
</template>

<script setup lang="ts">
import type { DateValue } from '@internationalized/date';
import {
  DatePickerCalendar,
  DatePickerCell,
  DatePickerCellTrigger,
  DatePickerContent,
  DatePickerField,
  DatePickerGrid,
  DatePickerGridBody,
  DatePickerGridHead,
  DatePickerGridRow,
  DatePickerHeadCell,
  DatePickerHeader,
  DatePickerHeading,
  DatePickerInput,
  DatePickerNext,
  DatePickerPrev,
  DatePickerRoot,
  DatePickerTrigger,
} from 'reka-ui';
import { ref } from 'vue';

const dateFieldElement = ref<HTMLElement>();

withDefaults(
  defineProps<{
    id: string;
    modelValue?: DateValue;
    disabled?: boolean;
    readonly?: boolean;
    required?: boolean;
    invalid?: boolean;
    includeTime?: boolean;
    hourCycle?: 12 | 24;
    calendarLabel?: string;
    rootProps?: Record<string, unknown>;
  }>(),
  {
    modelValue: undefined,
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
    includeTime: false,
    hourCycle: undefined,
    calendarLabel: 'Choose date',
    rootProps: () => ({}),
  },
);

defineEmits<{
  'update:modelValue': [value: DateValue | undefined];
  focus: [];
  blur: [];
}>();
</script>
