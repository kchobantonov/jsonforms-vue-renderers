<template>
  <div ref="panel" class="duration-picker" role="group" :aria-label="pickerLabel">
    <div class="duration-mode">
      <label :id="modeLabelId" :for="modeId">{{ modeLabel }}</label>
      <slot name="mode" v-bind="mode">
        <slot name="select" v-bind="mode">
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
      </slot>
    </div>
    <div class="duration-grid">
      <div v-for="unit in activeUnits" :key="unit" class="duration-unit">
        <component :is="widgets?.input ?? 'input'" v-bind="quantityProps(unit)" />
        <label :for="fieldId(unit)">{{ unitLabel(unit) }}</label>
        <component
          v-if="canRemove"
          :is="widgets?.button ?? 'button'"
          v-bind="removeProps"
          :aria-label="removeLabel(unit)"
          @click="removeAndFocus(unit)"
        >
          <span aria-hidden="true">×</span>
        </component>
      </div>
    </div>
    <div v-if="availableUnits.length" class="duration-add-unit">
      <label :id="addSelect.labelId" :for="addSelect.id">{{ addSelect.placeholder }}</label>
      <slot name="select" v-bind="addSelect">
        <select
          :id="addSelect.id"
          class="duration-native-control"
          value=""
          @change="addAndFocus(($event.target as HTMLSelectElement).value)"
        >
          <option value="" disabled>{{ addSelect.placeholder }}</option>
          <option v-for="option in addSelect.options" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
      </slot>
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
import { computed, nextTick, useId, useTemplateRef, type Component } from 'vue';
import { durationQuantity, type DurationUnit } from '../util/duration';
import type { useDurationInput } from '../util/useDurationInput';

interface DurationWidgets {
  input: Component;
  inputModel?: 'value' | 'modelValue';
  inputProps?: Record<string, unknown>;
  button: Component;
  cancelProps?: Record<string, unknown>;
  confirmProps?: Record<string, unknown>;
  removeProps?: Record<string, unknown>;
}

interface DurationSelect {
  id: string;
  labelId: string;
  value?: string | null;
  placeholder?: string;
  options: { value: string; label: string }[];
  change(value: unknown): void;
  closeAutoFocus?(event: Event): void;
}

const { editor, widgets } = defineProps<{
  editor: ReturnType<typeof useDurationInput>;
  widgets?: DurationWidgets;
}>();
defineSlots<{
  mode(props: typeof mode.value): unknown;
  select(props: DurationSelect): unknown;
}>();
const translate = useTranslator();
const panel = useTemplateRef<HTMLElement>('panel');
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
const removeProps = computed(() =>
  widgets ? { type: 'button', ...widgets.removeProps } : nativeAction,
);
const {
  activeUnits,
  availableUnits,
  addUnit,
  cancelLabel,
  confirm,
  fields,
  invalidPicker,
  okLabel,
  pickerLabel,
  removeUnit,
  setWeeks,
  showActions,
  toggle,
  updateField,
  weeksOnly,
} = editor;
const canRemove = computed(() => activeUnits.value.length > 1);
const addSelect = computed<DurationSelect>(() => ({
  id: `${modeId}-add`,
  labelId: `${modeId}-add-label`,
  value: null,
  placeholder: translate.value('duration.addUnit', 'Add unit'),
  options: availableUnits.value.map((value) => ({ value, label: unitLabel(value) })),
  change: addAndFocus,
  closeAutoFocus: focusAddedUnit,
}));
let addedUnit: DurationUnit | undefined;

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

function unitLabel(unit: DurationUnit) {
  return translate.value(`duration.${unit}`, translate.value(unitLabels[unit], unitLabels[unit]));
}

function removeLabel(unit: DurationUnit) {
  return translate.value('duration.removeUnit', 'Remove {unit}').replace('{unit}', unitLabel(unit));
}

async function focusUnit(unit: DurationUnit) {
  await nextTick();
  panel.value?.querySelector<HTMLElement>(`input#${CSS.escape(fieldId(unit))}`)?.focus();
}

function addAndFocus(value: unknown) {
  const unit = availableUnits.value.find((candidate) => candidate === value);
  if (!unit) return;
  addUnit(unit);
  addedUnit = unit;
  void focusUnit(unit);
}

function focusAddedUnit(event: Event) {
  if (!addedUnit) return;
  event.preventDefault();
  void focusUnit(addedUnit);
  addedUnit = undefined;
}

function removeAndFocus(unit: DurationUnit) {
  const index = activeUnits.value.indexOf(unit);
  removeUnit(unit);
  const next = activeUnits.value[Math.min(index, activeUnits.value.length - 1)];
  if (next) void focusUnit(next);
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
.duration-add-unit {
  display: grid;
  gap: 0.25rem;
  min-inline-size: 0;
}
.duration-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 2rem;
  gap: 0.55rem;
  margin-block-start: 0.6rem;
}
.duration-unit {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: subgrid;
  align-items: center;
  min-inline-size: 0;
}
.duration-add-unit {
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
