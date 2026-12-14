<template>
  <div class="duration-picker" role="group" :aria-label="pickerLabel">
    <div class="duration-mode">
      <label :id="modeLabelId" :for="modeId">{{ modeLabel }}</label>
      <slot name="mode" v-bind="mode">
        <select
          class="duration-native-control"
          :id="modeId"
          :value="mode.value"
          @change="changeMode(($event.target as HTMLSelectElement).value)"
        >
          <option v-for="option in mode.options" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
      </slot>
    </div>
    <div class="duration-grid">
      <div v-for="unit in activeUnits" :key="unit" class="duration-unit">
        <label :for="fieldId(unit)">{{ translate(unitLabels[unit], unitLabels[unit]) }}</label>
        <component :is="widgets?.input ?? 'input'" v-bind="quantityProps(unit)" />
      </div>
    </div>
    <div v-if="invalidPicker" class="duration-error" role="status">
      {{ translate('duration.invalidQuantity', 'Enter an exact non-negative whole number.') }}
    </div>
    <div v-if="showActions" class="duration-actions">
      <component :is="widgets?.button ?? 'button'" v-bind="cancelProps" @click="toggle(false)">
        {{ cancelLabel }}
      </component>
      <component
        :is="widgets?.button ?? 'button'"
        v-bind="confirmProps"
        :disabled="invalidPicker"
        @click="confirm"
      >
        {{ okLabel }}
      </component>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useTranslator } from '@jsonforms/vue';
import { computed, useId, type Component } from 'vue';
import { durationQuantity, type DurationUnit } from '../util/duration';
import type { useDurationInput } from '../util/useDurationInput';

interface DurationWidgets {
  input: Component;
  inputModel?: 'value' | 'modelValue';
  inputProps?: Record<string, unknown>;
  button: Component;
  cancelProps?: Record<string, unknown>;
  confirmProps?: Record<string, unknown>;
}

const { editor, widgets } = defineProps<{
  editor: ReturnType<typeof useDurationInput>;
  widgets?: DurationWidgets;
}>();
defineSlots<{ mode(props: typeof mode.value): unknown }>();
const translate = useTranslator();
const modeId = useId();
const modeLabelId = `${modeId}-label`;
const modeLabel = computed(() => translate.value('duration.mode', 'Duration units'));
const mode = computed(() => ({
  id: modeId,
  labelId: modeLabelId,
  value: weeksOnly.value ? 'weeks' : 'components',
  options: [
    { value: 'components', label: translate.value('duration.components', 'Date and time') },
    { value: 'weeks', label: translate.value('duration.weeksOnly', 'Weeks only') },
  ],
  change: changeMode,
}));
const nativeAction = { type: 'button', class: 'duration-native-control duration-native-action' };
const cancelProps = computed(() =>
  widgets ? { type: 'button', ...widgets.cancelProps } : nativeAction,
);
const confirmProps = computed(() =>
  widgets ? { type: 'button', ...widgets.confirmProps } : nativeAction,
);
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
function changeMode(value: unknown) {
  if (value === 'components' || value === 'weeks') setWeeks(value === 'weeks');
}

function fieldId(unit: DurationUnit) {
  return `${modeId}-${unit}`;
}

function quantityProps(unit: DurationUnit) {
  const common = {
    id: fieldId(unit),
    type: 'text',
    inputmode: 'numeric',
    'aria-invalid': durationQuantity(fields.value[unit]) === undefined,
  };
  if (!widgets) {
    return {
      ...common,
      class: 'duration-native-control duration-native-quantity',
      value: fields.value[unit],
      onInput: (event: Event) => updateField(unit, (event.target as HTMLInputElement).value),
    };
  }
  const model = widgets.inputModel ?? 'modelValue';
  return {
    ...widgets.inputProps,
    ...common,
    [model]: fields.value[unit],
    [`onUpdate:${model}`]: (value: string) => updateField(unit, value),
  };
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
.duration-unit {
  display: grid;
  gap: 0.25rem;
  min-inline-size: 0;
}
.duration-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(5.4rem, 1fr));
  gap: 0.55rem;
  margin-block-start: 0.6rem;
}
.duration-native-control {
  font: inherit;
  color: inherit;
  background: transparent;
  border: 1px solid currentColor;
  border-radius: var(--ant-border-radius, 0.35rem);
  padding: 0.3rem 0.5rem;
}
.duration-native-quantity {
  box-sizing: border-box;
  inline-size: 100%;
  min-inline-size: 0;
}
.duration-native-quantity[aria-invalid='true'],
.duration-error {
  color: var(--jsonforms-duration-error, #b42318);
}
.duration-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-block-start: 0.75rem;
}
.duration-native-action:disabled {
  opacity: 0.5;
}
</style>
