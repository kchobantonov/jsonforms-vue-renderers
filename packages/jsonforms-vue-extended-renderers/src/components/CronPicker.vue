<template>
  <div ref="panel" class="cron-picker" role="group" :aria-label="editor.pickerLabel.value">
    <div class="cron-row">
      <label :id="periodField.labelId" :for="periodId">{{ periodField.label }}</label>
      <slot name="period" v-bind="periodField">
        <select
          :id="periodId"
          class="cron-native-control"
          :value="periodField.value ?? ''"
          :disabled="periodField.disabled"
          @change="selectPeriod(($event.target as HTMLSelectElement).value)"
        >
          <option value="" disabled>{{ periodField.placeholder }}</option>
          <option v-for="option in periodField.options" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
      </slot>
    </div>
    <div v-for="row in rows" :key="row.field" class="cron-row">
      <label :id="row.labelId" :for="row.id">{{ row.label }}</label>
      <template v-if="row.selected === undefined">
        <CronAdvancedField
          :id="row.id"
          :class="nativeInputClass"
          :field="row.field"
          :value="row.value"
          :editor="editor"
          :widget="widgets?.input"
          :clear-label="row.clearTextLabel"
          :aria-labelledby="row.labelId"
          :aria-describedby="row.hintId"
          @cleared="focusChoice(row.labelId)"
        />
        <small :id="row.hintId" class="cron-advanced-hint">
          {{ t('cron.advanced', 'This field uses syntax that needs text entry.') }}
        </small>
      </template>
      <template v-else>
        <slot name="choices" v-bind="row">
          <details>
            <summary :id="row.id" class="cron-native-control" :aria-label="row.label">
              {{ row.summary }}
            </summary>
            <div class="cron-values">
              <component
                v-if="row.canReset"
                :is="button"
                v-bind="cancelProps"
                :aria-label="row.resetLabel"
                @click="row.reset"
              >
                {{ t('cron.every', 'Every') }}
              </component>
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
        </slot>
      </template>
    </div>
    <div class="cron-row">
      <label :id="expressionLabelId" :for="expressionId">
        {{ expressionLabel }}
      </label>
      <CronPickerInput
        :id="expressionId"
        :class="nativeInputClass"
        :widget="widgets?.input"
        :invalid="!!editor.pickerError.value"
        :value="editor.pickerText.value"
        v-bind="editor.pickerInputEvents"
        :placeholder="DEFAULT_CRON"
        :disabled="!editor.editable.value"
        :clearable="editor.clearAllowed.value"
        :clear-label="clearTextLabel(expressionLabel)"
        :aria-labelledby="expressionLabelId"
        :aria-invalid="!!editor.pickerError.value"
        :aria-describedby="editor.pickerError.value ? errorId : undefined"
        @change="editor.changeExpression"
        @clear="editor.clearPickerText"
      />
    </div>
    <p v-if="editor.pickerError.value" :id="errorId" role="alert">
      {{ editor.pickerError.value }}
    </p>
    <div v-if="editor.showActions.value" class="cron-actions">
      <component :is="button" v-bind="cancelProps" @click="editor.toggle(false)">
        {{ editor.cancelLabel.value }}
      </component>
      <component :is="button" v-bind="confirmProps" :disabled="cannotApply" @click="editor.apply">
        {{ editor.applyLabel.value }}
      </component>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed, nextTick, useId, useTemplateRef, type Component } from 'vue';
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
import CronAdvancedField from './CronAdvancedField.vue';
import CronPickerInput, { type CronInputWidget } from './CronPickerInput.vue';

const props = defineProps<{
  editor: ReturnType<typeof useCronInput>;
  widgets?: {
    button: Component;
    input?: CronInputWidget;
    cancelProps: Record<string, unknown>;
    confirmProps: Record<string, unknown>;
  };
}>();
defineSlots<{
  period(props: typeof periodField.value): unknown;
  choices(props: (typeof rows.value)[number]): unknown;
}>();
const translate = useTranslator();
const t = (key: string, fallback: string) => translate.value(key, fallback);
const errorId = useId();
const periodId = useId();
const expressionId = `${periodId}-expression`;
const expressionLabelId = `${expressionId}-label`;
const expressionLabel = computed(() => t('cron.expression', 'Expression'));
const panel = useTemplateRef<HTMLElement>('panel');
const nativeInputClass = computed(() => (props.widgets?.input ? undefined : 'cron-native-control'));
const periods: readonly [CronPeriod, string][] = [
  ['year', 'Yearly'],
  ['month', 'Monthly'],
  ['week', 'Weekly'],
  ['day', 'Daily'],
  ['hour', 'Hourly'],
  ['minute', 'Every minute'],
  ['second', 'Every second'],
];
const periodField = computed(() => ({
  id: periodId,
  labelId: `${periodId}-label`,
  label: t('cron.repeats', 'Repeats'),
  placeholder: t('cron.chooseRepeats', 'Choose how often'),
  value: props.editor.period.value,
  disabled: !props.editor.editable.value,
  options: periods.map(([value, label]) => ({ value, label: t(`cron.period.${value}`, label) })),
  change: selectPeriod,
}));
const button = computed(() => props.widgets?.button ?? 'button');
const nativeButton = { type: 'button', class: 'cron-native-control cron-native-button' };
const cancelProps = computed(() => props.widgets?.cancelProps ?? nativeButton);
const confirmProps = computed(() => props.widgets?.confirmProps ?? nativeButton);
const cannotApply = computed(() => {
  const { editable, pickerError, composingPicker } = props.editor;
  return !editable.value || !!pickerError.value || composingPicker.value;
});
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
    const id = `${periodId}-${field}`;
    const every = t('cron.every', 'Every');
    const label = t(`cron.${field}`, fieldLabels[field]);
    return {
      id,
      labelId: `${id}-label`,
      hintId: `${id}-hint`,
      field,
      value,
      selected,
      label,
      clearTextLabel: clearTextLabel(label),
      resetLabel: `${every}: ${label}`,
      canReset: props.editor.clearAllowed.value && !!selected?.length,
      reset: () => changeChoices(field, []),
      every,
      summary: selected?.length ? value : every,
      disabled: !props.editor.editable.value,
      change: (values: unknown) => changeChoices(field, values),
      choices: Array.from({ length: size }, (_, index) => {
        const number = low + index;
        const label = labelFor(number, field);
        return { value: number, label: t(`cron.value.${field}.${label}`, label) };
      }),
    };
  }),
);

function selectPeriod(value: unknown) {
  const selected = periods.find(([period]) => period === value);
  if (selected) props.editor.changePeriod(selected[0]);
}

function changeChoices(field: CronField, selection: unknown) {
  if (!props.editor.editable.value) return;
  const values = Array.isArray(selection) ? selection : [];
  const selected = values.filter((value): value is number => Number.isInteger(value));
  props.editor.changeField(field, formatField(selected, field));
}

function clearTextLabel(label: string) {
  return `${props.editor.clearLabel.value}: ${label}`;
}

async function focusChoice(labelId: string) {
  await nextTick();
  const label = panel.value?.querySelector(`#${CSS.escape(labelId)}`);
  label?.parentElement
    ?.querySelector<HTMLElement>('input[role="combobox"], button[role="combobox"], summary')
    ?.focus();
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
.cron-advanced-hint {
  grid-column: 2;
}
.cron-native-control,
:deep(.cron-native-text input) {
  min-inline-size: 0;
  border: 1px solid color-mix(in srgb, currentColor 28%, transparent);
  border-radius: var(--ant-border-radius, 0.35rem);
  background: inherit;
  color: inherit;
  padding: 0.2rem 0.45rem;
  font: inherit;
}
summary,
.cron-native-button {
  cursor: pointer;
}
.cron-native-button:disabled {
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
