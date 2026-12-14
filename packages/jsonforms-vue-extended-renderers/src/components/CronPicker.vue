<template>
  <div class="cron-picker" role="group" :aria-label="editor.pickerLabel.value">
    <label class="cron-row">
      <span>{{ t('cron.repeats', 'Repeats') }}</span>
      <select
        :value="editor.period.value ?? ''"
        :disabled="!editor.editable.value"
        @change="selectPeriod"
      >
        <option value="" disabled>{{ t('cron.chooseRepeats', 'Choose how often') }}</option>
        <option v-for="[period, name] in periods" :key="period" :value="period">
          {{ t(`cron.period.${period}`, name) }}
        </option>
      </select>
    </label>
    <div v-for="row in rows" :key="row.field" class="cron-row">
      <label v-if="row.selected === undefined" class="cron-advanced">
        <span>{{ row.label }}</span>
        <input
          :value="row.value"
          :disabled="!editor.editable.value"
          @input="editor.changeField(row.field, ($event.target as HTMLInputElement).value)"
        />
        <small>{{ t('cron.advanced', 'This field uses syntax that needs text entry.') }}</small>
      </label>
      <template v-else>
        <span>{{ row.label }}</span>
        <details>
          <summary :aria-label="row.label">{{ row.summary }}</summary>
          <div class="cron-values">
            <button
              type="button"
              :disabled="!editor.editable.value"
              @click="editor.changeField(row.field, '*')"
            >
              {{ t('cron.every', 'Every') }}
            </button>
            <label v-for="choice in row.choices" :key="choice.value">
              <input
                type="checkbox"
                :checked="row.selected.includes(choice.value)"
                :disabled="!editor.editable.value"
                @change="toggleChoice(row.field, row.selected, choice.value)"
              />
              {{ choice.label }}
            </label>
          </div>
        </details>
      </template>
    </div>
    <label class="cron-row">
      <span>{{ t('cron.expression', 'Expression') }}</span>
      <input
        :value="editor.draft.value"
        :placeholder="DEFAULT_CRON"
        :disabled="!editor.editable.value"
        :aria-invalid="!!editor.pickerError.value"
        :aria-describedby="editor.pickerError.value ? errorId : undefined"
        spellcheck="false"
        @input="editor.changeExpression(($event.target as HTMLInputElement).value)"
      />
    </label>
    <p v-if="editor.pickerError.value" :id="errorId" role="alert">
      {{ editor.pickerError.value }}
    </p>
    <div v-if="editor.showActions.value" class="cron-actions">
      <button type="button" @click="editor.toggle(false)">{{ editor.cancelLabel.value }}</button>
      <button
        type="button"
        :disabled="!editor.editable.value || !!editor.pickerError.value"
        @click="editor.apply"
      >
        {{ editor.applyLabel.value }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed, useId } from 'vue';
import {
  CRON_FIELDS,
  DEFAULT_CRON,
  FIELD_RANGE,
  formatField,
  labelFor,
  parseField,
  type CronField,
  type CronPeriod,
} from '../core/cron';
import type { useCronInput } from '../util/useCronInput';

const props = defineProps<{ editor: ReturnType<typeof useCronInput> }>();
const translate = useTranslator();
const t = (key: string, fallback: string) => translate.value(key, fallback);
const errorId = useId();
const periods: readonly [CronPeriod, string][] = [
  ['year', 'Yearly'],
  ['month', 'Monthly'],
  ['week', 'Weekly'],
  ['day', 'Daily'],
  ['hour', 'Hourly'],
  ['minute', 'Every minute'],
  ['second', 'Every second'],
];
const fieldLabels: Record<CronField, string> = {
  second: 'Second',
  minute: 'Minute',
  hour: 'Hour',
  dayOfMonth: 'Day of month',
  month: 'Month',
  dayOfWeek: 'Day of week',
};
const rows = computed(() =>
  props.editor.shownFields.value.map((field) => {
    const value = props.editor.fields.value[CRON_FIELDS.indexOf(field)];
    const parsed = parseField(value, field);
    const [low, high] = FIELD_RANGE[field];
    const size = high - low + 1;
    const selected = parsed?.length === size ? [] : parsed;
    return {
      field,
      value,
      selected,
      label: t(`cron.${field}`, fieldLabels[field]),
      summary: selected?.length ? value : t('cron.every', 'Every'),
      choices: Array.from({ length: size }, (_, index) => {
        const number = low + index;
        const label = labelFor(number, field);
        return { value: number, label: t(`cron.value.${field}.${label}`, label) };
      }),
    };
  }),
);

function selectPeriod(event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  const selected = periods.find(([period]) => period === value);
  if (selected) props.editor.changePeriod(selected[0]);
}

function toggleChoice(field: CronField, selected: number[], value: number) {
  const values = selected.includes(value)
    ? selected.filter((item) => item !== value)
    : [...selected, value];
  props.editor.changeField(field, formatField(values, field));
}
</script>

<style scoped>
.cron-picker {
  display: grid;
  gap: 0.5rem;
  inline-size: min(23rem, calc(100vw - 2rem));
  max-block-size: min(29rem, 70vh);
  overflow: auto;
  padding: 0.65rem;
  background: var(--jsonforms-cron-surface, var(--jsonforms-shadcn-surface, Canvas));
  color: var(--jsonforms-cron-color, var(--jsonforms-shadcn-text, CanvasText));
  font-size: 0.875rem;
}
.cron-row {
  display: grid;
  grid-template-columns: minmax(5rem, 1fr) minmax(0, 2fr);
  gap: 0.4rem;
  align-items: start;
}
.cron-advanced {
  display: contents;
}
.cron-advanced small {
  grid-column: 2;
}
.cron-picker :is(input:not([type='checkbox']), select, summary, button) {
  min-inline-size: 0;
  border: 1px solid color-mix(in srgb, currentColor 28%, transparent);
  border-radius: 0.35rem;
  background: inherit;
  color: inherit;
  padding: 0.2rem 0.45rem;
  font: inherit;
}
.cron-picker :is(summary, button) {
  cursor: pointer;
}
.cron-picker button:disabled {
  opacity: 0.5;
  cursor: default;
}
.cron-values {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.5rem;
  max-block-size: 8rem;
  overflow: auto;
  padding: 0.35rem 0.2rem;
}
.cron-values label {
  white-space: nowrap;
}
.cron-actions {
  display: flex;
  justify-content: end;
  gap: 0.4rem;
}
.cron-picker [role='alert'] {
  margin: 0;
  color: var(--jsonforms-cron-error, var(--jsonforms-shadcn-danger, #b42318));
}
</style>
