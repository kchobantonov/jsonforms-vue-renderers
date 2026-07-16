<template>
  <PopoverRoot v-model:open="open">
    <PopoverTrigger
      :id="id"
      class="jsonforms-reka-month-trigger"
      :disabled="disabled"
      :aria-disabled="readonly ? 'true' : undefined"
      :aria-invalid="invalid ? 'true' : undefined"
      :aria-label="calendarLabel"
      @focus="$emit('focus')"
      @blur="$emit('blur')"
      @click="preventReadonlyOpen"
    >
      <span :class="{ 'jsonforms-reka-month-placeholder': !displayValue }">
        {{ displayValue || placeholder }}
      </span>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Z" />
      </svg>
    </PopoverTrigger>
    <PopoverContent
      class="jsonforms-reka-date-popover jsonforms-reka-month-popover"
      :side-offset="6"
      align="start"
      @open-auto-focus.prevent
    >
      <MonthPickerRoot
        v-slot="{ grid }"
        :model-value="modelValue"
        :disabled="disabled"
        :readonly="readonly"
        v-bind="rootProps"
        @update:model-value="selectMonth"
      >
        <MonthPickerHeader class="jsonforms-reka-calendar-header">
          <MonthPickerPrev class="jsonforms-reka-calendar-nav" aria-label="Previous year">
            <span aria-hidden="true">‹</span>
          </MonthPickerPrev>
          <MonthPickerHeading class="jsonforms-reka-calendar-heading" />
          <MonthPickerNext class="jsonforms-reka-calendar-nav" aria-label="Next year">
            <span aria-hidden="true">›</span>
          </MonthPickerNext>
        </MonthPickerHeader>
        <MonthPickerGrid class="jsonforms-reka-month-grid">
          <MonthPickerGridBody>
            <MonthPickerGridRow
              v-for="(months, index) in grid.rows"
              :key="`months-${index}`"
              class="jsonforms-reka-month-row"
            >
              <MonthPickerCell
                v-for="month in months"
                :key="month.toString()"
                :date="month"
                class="jsonforms-reka-month-cell"
              >
                <MonthPickerCellTrigger :month="month" class="jsonforms-reka-month-cell-trigger" />
              </MonthPickerCell>
            </MonthPickerGridRow>
          </MonthPickerGridBody>
        </MonthPickerGrid>
      </MonthPickerRoot>
    </PopoverContent>
  </PopoverRoot>
</template>

<script setup lang="ts">
import type { DateValue } from '@internationalized/date';
import {
  MonthPickerCell,
  MonthPickerCellTrigger,
  MonthPickerGrid,
  MonthPickerGridBody,
  MonthPickerGridRow,
  MonthPickerHeader,
  MonthPickerHeading,
  MonthPickerNext,
  MonthPickerPrev,
  MonthPickerRoot,
  PopoverContent,
  PopoverRoot,
  PopoverTrigger,
} from 'reka-ui';
import { ref } from 'vue';

const props = withDefaults(
  defineProps<{
    id: string;
    modelValue?: DateValue;
    displayValue?: string;
    placeholder?: string;
    disabled?: boolean;
    readonly?: boolean;
    invalid?: boolean;
    calendarLabel?: string;
    rootProps?: Record<string, unknown>;
  }>(),
  {
    modelValue: undefined,
    displayValue: '',
    placeholder: 'Select month',
    disabled: false,
    readonly: false,
    invalid: false,
    calendarLabel: 'Choose month and year',
    rootProps: () => ({}),
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: DateValue | undefined];
  focus: [];
  blur: [];
}>();

const open = ref(false);
const selectMonth = (value: DateValue | DateValue[] | undefined) => {
  if (Array.isArray(value)) return;
  emit('update:modelValue', value);
  open.value = false;
};
const preventReadonlyOpen = (event: MouseEvent) => {
  if (!props.readonly) return;
  event.preventDefault();
  open.value = false;
};
</script>
