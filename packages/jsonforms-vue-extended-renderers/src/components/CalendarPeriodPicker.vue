<template>
  <section class="jsonforms-calendar-period" :aria-label="label">
    <component :is="'style'">{{ styles }}</component>
    <div class="jsonforms-calendar-period-heading">
      <button
        type="button"
        :disabled="disabled || atFirstPage"
        :aria-label="previousLabel"
        @click="page -= pageSize"
      >
        ‹
      </button>
      <span aria-live="polite">{{ heading }}</span>
      <button
        type="button"
        :disabled="disabled || atLastPage"
        :aria-label="nextLabel"
        @click="page += pageSize"
      >
        ›
      </button>
    </div>
    <div class="jsonforms-calendar-period-grid">
      <button
        v-for="option in choices"
        :key="option.label"
        type="button"
        :disabled="disabled || !option.value"
        :aria-pressed="option.selected"
        @click="select(option.value)"
      >
        {{ option.label }}
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import dayjs from 'dayjs';
import { computed, ref, watch } from 'vue';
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
}>();
const emit = defineEmits<{ select: [date: string] }>();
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
      page.value = props.view === 'year' ? current - (current % 12) : current;
    }
  },
  { immediate: true },
);

const monthFormat = computed(
  () =>
    new Intl.DateTimeFormat(props.locale, {
      month: 'short',
      timeZone: 'UTC',
    }),
);
const choices = computed(() => {
  const base = selected.value ?? dayjs();
  const bounds = { min: props.min, max: props.max };
  return Array.from({ length: 12 }, (_, index) => {
    if (props.view === 'year') {
      const year = page.value + index;
      return {
        label: String(year),
        value: formatCalendarPeriodDate(base.year(year), 'year', bounds, props.allows)?.format(
          'YYYY-MM-DD',
        ),
        selected: selected.value?.year() === year,
      };
    }
    const month = base.year(page.value).month(index);
    return {
      label: monthFormat.value.format(new Date(Date.UTC(2000, index, 1))),
      value: formatCalendarPeriodDate(month, 'month', bounds, props.allows)?.format('YYYY-MM-DD'),
      selected: selected.value?.year() === page.value && selected.value?.month() === index,
    };
  });
});

function select(date: string | undefined) {
  if (date && !props.disabled && props.allows?.(date) !== false) emit('select', date);
}
</script>
