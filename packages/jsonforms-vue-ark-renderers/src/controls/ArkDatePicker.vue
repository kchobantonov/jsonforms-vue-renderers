<template>
  <DatePickerRoot
    :id="id"
    :model-value="pickerValue"
    :disabled="disabled"
    :read-only="readOnly"
    :invalid="invalid"
    :required="required"
    :placeholder="placeholder"
    :open-on-click="true"
    v-bind="arkProps('DatePickerRoot')"
    @value-change="onValueChange"
  >
    <DatePickerControl class="jsonforms-ark-date-picker-control">
      <DatePickerInput
        :id="id"
        :class="inputClass"
        :autofocus="autofocus"
        :aria-invalid="invalid"
        v-bind="arkProps('DatePickerInput')"
        @focus="$emit('focus')"
        @blur="$emit('blur')"
      />
      <DatePickerClearTrigger
        v-if="clearable && modelValue"
        class="jsonforms-ark-date-picker-clear"
        aria-label="Clear date"
        title="Clear date"
        v-bind="arkProps('DatePickerClearTrigger')"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      </DatePickerClearTrigger>
      <DatePickerTrigger
        class="jsonforms-ark-date-picker-trigger"
        aria-label="Open calendar"
        title="Open calendar"
        v-bind="arkProps('DatePickerTrigger')"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
          <path d="M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v15H3V6a2 2 0 0 1 2-2Z" />
        </svg>
      </DatePickerTrigger>
    </DatePickerControl>

    <DatePickerPositioner class="jsonforms-ark-date-picker-positioner">
      <DatePickerContent class="jsonforms-ark-date-picker-content">
        <DatePickerView view="day" class="jsonforms-ark-date-picker-view">
          <DatePickerContext v-slot="api">
            <CalendarViewControl />
            <DatePickerTable class="jsonforms-ark-date-picker-table">
              <DatePickerTableHead>
                <DatePickerTableRow>
                  <DatePickerTableHeader
                    v-for="(weekDay, index) in api.weekDays"
                    :key="index"
                    class="jsonforms-ark-date-picker-table-header"
                  >
                    {{ weekDay.short }}
                  </DatePickerTableHeader>
                </DatePickerTableRow>
              </DatePickerTableHead>
              <DatePickerTableBody>
                <DatePickerTableRow v-for="(week, weekIndex) in api.weeks" :key="weekIndex">
                  <DatePickerTableCell v-for="(day, dayIndex) in week" :key="dayIndex" :value="day">
                    <DatePickerTableCellTrigger class="jsonforms-ark-date-picker-cell-trigger">
                      {{ day.day }}
                    </DatePickerTableCellTrigger>
                  </DatePickerTableCell>
                </DatePickerTableRow>
              </DatePickerTableBody>
            </DatePickerTable>
          </DatePickerContext>
        </DatePickerView>

        <DatePickerView view="month" class="jsonforms-ark-date-picker-view">
          <DatePickerContext v-slot="api">
            <CalendarViewControl />
            <DatePickerTable class="jsonforms-ark-date-picker-table">
              <DatePickerTableBody>
                <DatePickerTableRow
                  v-for="(months, rowIndex) in api.getMonthsGrid({ columns: 4, format: 'short' })"
                  :key="rowIndex"
                >
                  <DatePickerTableCell
                    v-for="(month, monthIndex) in months"
                    :key="monthIndex"
                    :value="month.value"
                  >
                    <DatePickerTableCellTrigger class="jsonforms-ark-date-picker-grid-trigger">
                      {{ month.label }}
                    </DatePickerTableCellTrigger>
                  </DatePickerTableCell>
                </DatePickerTableRow>
              </DatePickerTableBody>
            </DatePickerTable>
          </DatePickerContext>
        </DatePickerView>

        <DatePickerView view="year" class="jsonforms-ark-date-picker-view">
          <DatePickerContext v-slot="api">
            <CalendarViewControl />
            <DatePickerTable class="jsonforms-ark-date-picker-table">
              <DatePickerTableBody>
                <DatePickerTableRow
                  v-for="(years, rowIndex) in api.getYearsGrid({ columns: 4 })"
                  :key="rowIndex"
                >
                  <DatePickerTableCell
                    v-for="(year, yearIndex) in years"
                    :key="yearIndex"
                    :value="year.value"
                  >
                    <DatePickerTableCellTrigger class="jsonforms-ark-date-picker-grid-trigger">
                      {{ year.label }}
                    </DatePickerTableCellTrigger>
                  </DatePickerTableCell>
                </DatePickerTableRow>
              </DatePickerTableBody>
            </DatePickerTable>
          </DatePickerContext>
        </DatePickerView>
      </DatePickerContent>
    </DatePickerPositioner>
  </DatePickerRoot>
</template>

<script setup lang="ts">
import {
  DatePickerContent,
  DatePickerContext,
  DatePickerControl,
  DatePickerClearTrigger,
  DatePickerInput,
  DatePickerNextTrigger,
  DatePickerPositioner,
  DatePickerPrevTrigger,
  DatePickerRangeText,
  DatePickerRoot,
  DatePickerTable,
  DatePickerTableBody,
  DatePickerTableCell,
  DatePickerTableCellTrigger,
  DatePickerTableHead,
  DatePickerTableHeader,
  DatePickerTableRow,
  DatePickerTrigger,
  DatePickerView,
  DatePickerViewControl,
  DatePickerViewTrigger,
  parseDate,
  type DatePickerValueChangeDetails,
  type DateValue,
} from '@ark-ui/vue/date-picker';
import { computed, defineComponent, h, type PropType } from 'vue';

const props = defineProps({
  id: { type: String, required: true },
  modelValue: { type: String, default: '' },
  inputClass: { type: [String, Array, Object] as PropType<any>, default: undefined },
  disabled: Boolean,
  readOnly: Boolean,
  invalid: Boolean,
  required: Boolean,
  autofocus: Boolean,
  clearable: Boolean,
  placeholder: { type: String, default: undefined },
  arkProps: {
    type: Function as PropType<(part: string) => Record<string, unknown>>,
    default: () => ({}),
  },
});

const emit = defineEmits<{
  change: [value: string];
  focus: [];
  blur: [];
}>();

const pickerValue = computed<DateValue[]>(() => {
  if (!props.modelValue) return [];
  try {
    return [parseDate(props.modelValue)];
  } catch {
    return [];
  }
});

const onValueChange = (details: DatePickerValueChangeDetails) => {
  emit('change', details.valueAsString[0] ?? '');
};

const icon = (path: string) =>
  h(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'aria-hidden': 'true',
    },
    [h('path', { d: path })],
  );

const CalendarViewControl = defineComponent({
  setup() {
    return () =>
      h(DatePickerViewControl, { class: 'jsonforms-ark-date-picker-view-control' }, () => [
        h(
          DatePickerPrevTrigger,
          { class: 'jsonforms-ark-date-picker-nav-trigger', 'aria-label': 'Previous' },
          () => icon('m15 18-6-6 6-6'),
        ),
        h(DatePickerViewTrigger, { class: 'jsonforms-ark-date-picker-view-trigger' }, () =>
          h(DatePickerRangeText),
        ),
        h(
          DatePickerNextTrigger,
          { class: 'jsonforms-ark-date-picker-nav-trigger', 'aria-label': 'Next' },
          () => icon('m9 18 6-6-6-6'),
        ),
      ]);
  },
});
</script>
