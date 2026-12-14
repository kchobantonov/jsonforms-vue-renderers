<template>
  <div class="duration-picker" role="group" :aria-label="pickerLabel">
    <label class="duration-mode">
      {{ translate('duration.mode', 'Duration units') }}
      <select :value="weeksOnly ? 'weeks' : 'components'" @change="changeMode">
        <option value="components">{{ translate('duration.components', 'Date and time') }}</option>
        <option value="weeks">{{ translate('duration.weeksOnly', 'Weeks only') }}</option>
      </select>
    </label>
    <div class="duration-grid">
      <label v-for="unit in activeUnits" :key="unit">
        {{ translate(unitLabels[unit], unitLabels[unit]) }}
        <input
          type="text"
          inputmode="numeric"
          :value="fields[unit]"
          :aria-invalid="durationQuantity(fields[unit]) === undefined"
          @input="updateField(unit, ($event.target as HTMLInputElement).value)"
        />
      </label>
    </div>
    <div v-if="invalidPicker" class="duration-error" role="status">
      {{ translate('duration.invalidQuantity', 'Enter an exact non-negative whole number.') }}
    </div>
    <div v-if="showActions" class="duration-actions">
      <button type="button" @click="toggle(false)">{{ cancelLabel }}</button>
      <button type="button" :disabled="invalidPicker" @click="confirm">{{ okLabel }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { durationQuantity, type DurationUnit } from '../util/duration';
import type { useDurationInput } from '../util/useDurationInput';

const { editor } = defineProps<{ editor: ReturnType<typeof useDurationInput> }>();
const translate = useTranslator();
const {
  activeUnits,
  cancelLabel,
  confirm,
  fields,
  invalidPicker,
  okLabel,
  pickerLabel,
  setWeeks,
  showActions,
  toggle,
  updateField,
  weeksOnly,
} = editor;

const unitLabels: Record<DurationUnit, string> = {
  years: 'Years',
  months: 'Months',
  days: 'Days',
  hours: 'Hours',
  minutes: 'Minutes',
  seconds: 'Seconds',
  weeks: 'Weeks',
};
function changeMode(event: Event) {
  setWeeks((event.target as HTMLSelectElement).value === 'weeks');
}
</script>

<style scoped>
.duration-picker {
  box-sizing: border-box;
  inline-size: min(22rem, calc(100vw - 2rem));
  padding: 0.75rem;
  color: var(--jsonforms-duration-color, inherit);
  background: var(--jsonforms-duration-surface, transparent);
  font: inherit;
}
.duration-mode,
.duration-grid label {
  display: grid;
  gap: 0.25rem;
}
.duration-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(5.4rem, 1fr));
  gap: 0.55rem;
  margin-block-start: 0.6rem;
}
.duration-picker :is(input, select, button) {
  font: inherit;
  color: inherit;
  background: transparent;
  border: 1px solid currentColor;
  border-radius: 0.35rem;
  padding: 0.3rem 0.5rem;
}
.duration-picker input {
  box-sizing: border-box;
  inline-size: 100%;
  min-inline-size: 0;
}
.duration-picker :is(input[aria-invalid='true'], .duration-error) {
  color: var(--jsonforms-duration-error, #b42318);
}
.duration-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-block-start: 0.75rem;
}
.duration-actions button:disabled {
  opacity: 0.5;
}
</style>
