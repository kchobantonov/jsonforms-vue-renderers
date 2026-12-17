<template>
  <section class="jsonforms-calendar-period" :aria-label="label">
    <component :is="'style'">{{ styles }}</component>
    <div class="jsonforms-calendar-period-heading">
      <component
        :is="button ?? 'button'"
        v-bind="navigationAppearance"
        :disabled="disabled || atFirstPage"
        :aria-label="previousLabel"
        @click="page -= pageSize"
      >
        <span class="jsonforms-calendar-direction" aria-hidden="true">‹</span>
      </component>
      <span aria-live="polite">{{ heading }}</span>
      <component
        :is="button ?? 'button'"
        v-bind="navigationAppearance"
        :disabled="disabled || atLastPage"
        :aria-label="nextLabel"
        @click="page += pageSize"
      >
        <span class="jsonforms-calendar-direction" aria-hidden="true">›</span>
      </component>
    </div>
    <div class="jsonforms-calendar-period-grid">
      <component
        :is="button ?? 'button'"
        v-for="option in choices"
        :key="option.key"
        v-bind="option.selected ? selectedAppearance : optionAppearance"
        :disabled="disabled || !option.value"
        :aria-pressed="option.selected"
        @click="select(option.value)"
      >
        {{ option.label }}
      </component>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import dayjs from 'dayjs';
import { computed, ref, watch, type Component } from 'vue';
import { formatCalendarPeriodDate } from '@chobantonov/jsonforms-vue-renderer-common';
import styles from './calendarPeriodPicker.css?inline';

const props = defineProps<{
  view: 'month' | 'year';
  value?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  locale?: string;
  allows?: (date: string) => boolean;
  button?: Component;
  navigationProps?: Record<string, unknown>;
  optionProps?: Record<string, unknown>;
  selectedProps?: Record<string, unknown>;
}>();
const form = useJsonForms(true);
const emit = defineEmits<{ select: [date: string] }>();
const baseAppearance = computed(() => ({
  type: 'button',
  class: props.button ? undefined : 'jsonforms-calendar-native',
}));
const navigationAppearance = computed(() => ({
  ...baseAppearance.value,
  ...props.navigationProps,
}));
const optionAppearance = computed(() => ({ ...baseAppearance.value, ...props.optionProps }));
const selectedAppearance = computed(() => ({ ...optionAppearance.value, ...props.selectedProps }));
const selected = computed(() => (props.value ? dayjs(props.value) : undefined));
const firstYear = computed(() => (props.min ? Number(props.min.slice(0, 4)) : 1000));
const lastYear = computed(() => (props.max ? Number(props.max.slice(0, 4)) : 9999));
const pageSize = computed(() => (props.view === 'year' ? 12 : 1));
const page = ref(0);
const atFirstPage = computed(() => page.value <= firstYear.value);
const atLastPage = computed(() => page.value + pageSize.value > lastYear.value);
const heading = computed(() =>
  props.view === 'year' ? `${page.value}–${page.value + 11}` : page.value,
);
const translate = useTranslator(true);
const label = computed(() =>
  props.view === 'year'
    ? (translate?.value('date.chooseYear', 'Choose year') ?? 'Choose year')
    : (translate?.value('date.chooseMonth', 'Choose month') ?? 'Choose month'),
);
const previousLabel = computed(
  () => translate?.value('date.previousPeriod', 'Previous period') ?? 'Previous period',
);
const nextLabel = computed(
  () => translate?.value('date.nextPeriod', 'Next period') ?? 'Next period',
);

watch(
  [selected, firstYear, lastYear, pageSize],
  () => {
    const current = Math.max(
      firstYear.value,
      Math.min(lastYear.value, (selected.value ?? dayjs()).year()),
    );
    if (current < page.value || current >= page.value + pageSize.value) {
      page.value = current - (current % pageSize.value);
    }
  },
  { immediate: true },
);

const monthFormatOptions = { month: 'short', timeZone: 'UTC' } as const;
const monthLocale = computed(() => props.locale ?? form?.i18n?.locale);
const monthFormat = computed(() => {
  try {
    return new Intl.DateTimeFormat(monthLocale.value?.replace(/_/g, '-'), monthFormatOptions);
  } catch {
    return new Intl.DateTimeFormat(undefined, monthFormatOptions);
  }
});

function formatChoice(date: ReturnType<typeof dayjs>) {
  const bounds = { min: props.min, max: props.max };
  return formatCalendarPeriodDate(date, props.view, bounds, props.allows)?.format('YYYY-MM-DD');
}

function yearChoices(base: ReturnType<typeof dayjs>) {
  return Array.from({ length: 12 }, (_, index) => {
    const year = page.value + index;
    return {
      key: year,
      label: String(year),
      value: formatChoice(base.year(year)),
      selected: selected.value?.year() === year,
    };
  });
}

function monthChoices(base: ReturnType<typeof dayjs>) {
  const year = page.value;
  const selectedMonth = selected.value?.year() === year ? selected.value.month() : undefined;
  return Array.from({ length: 12 }, (_, month) => ({
    key: `${year}-${month}`,
    label: monthFormat.value.format(new Date(Date.UTC(2000, month, 1))),
    value: formatChoice(base.year(year).month(month)),
    selected: selectedMonth === month,
  }));
}

const choices = computed(() => {
  const base = selected.value ?? dayjs();
  return props.view === 'year' ? yearChoices(base) : monthChoices(base);
});

function select(date: string | undefined) {
  if (date && !props.disabled && props.allows?.(date) !== false) emit('select', date);
}
</script>
