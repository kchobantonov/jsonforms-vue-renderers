<template>
  <CellContent :errors="error || cell.errors">
    <ClearableField
      :id="inputId(cell)"
      :disabled="!cell.enabled"
      :readonly="cell.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? timeFormat"
      :model-value="inputModel"
      :clearable="clearable"
      :aria-invalid="!!(error || cell.errors)"
      density="compact"
      hide-details
      v-bind="mergeProps(inputEvents, vuetifyProps('v-text-field'))"
      @update:model-value="change"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <template #prepend-inner>
        <v-menu
          v-model="showMenu"
          :close-on-content-click="false"
          transition="scale-transition"
          :min-width="ampm && useSeconds ? '340px' : '290px'"
          :disabled="!editable"
          v-bind="vuetifyProps('v-menu')"
        >
          <template #activator="{ props: activatorProps }">
            <v-icon v-bind="activatorProps" tabindex="-1">{{ pickerIcon }}</v-icon>
          </template>
          <ClockViewPicker
            v-if="showMenu"
            :model-value="pickerValue"
            :use-seconds="useSeconds"
            :views="clockViews"
            :format="ampm ? 'ampm' : '24hr'"
            :ampm-in-title="ampm"
            title=""
            v-bind="vuetifyProps('v-time-picker')"
            :min="clockWindow.min"
            :max="clockWindow.max"
            @update:model-value="updatePicker"
            @update:minute="closeAfterSelection(false)"
            @update:second="closeAfterSelection(true)"
          />
        </v-menu>
      </template>
    </ClearableField>
  </CellContent>
</template>

<script setup lang="ts">
import ClearableField from '../components/ClearableField.vue';
import type { ControlElement } from '@jsonforms/core';
import {
  isClockSelectionAllowed,
  useClockPickerBounds,
  explicitClockViews,
  useTemporalDraft,
} from '@chobantonov/jsonforms-vue-renderer-common';
import ClockViewPicker from '../components/ClockViewPicker.vue';
import { vuetifyClockWindow } from '../util/clockPicker';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { expandLocaleFormat, parseDateTime, useIcons } from '@jsonforms/vue-vuetify';
import { computed, mergeProps, ref } from 'vue';
import { VIcon, VMenu } from 'vuetify/components';
import CellContent from './CellContent.vue';
import { inputId, useVuetifyExtendedCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const showMenu = ref(false);
const icons = useIcons();
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange, vuetifyProps } =
  useVuetifyExtendedCell(
    useJsonFormsCell(props as RendererProps<ControlElement>),
    (value) => value || '',
  );

const editable = computed(() => cell.value.enabled && !cell.value.readonly);
const ampm = computed(() => appliedOptions.value.ampm === true);
const timeFormat = computed(() =>
  typeof appliedOptions.value.timeFormat === 'string'
    ? (expandLocaleFormat(appliedOptions.value.timeFormat) ?? appliedOptions.value.timeFormat)
    : (expandLocaleFormat('LT') ?? 'H:mm'),
);
const timeSaveFormat = computed(() => appliedOptions.value.timeSaveFormat ?? 'HH:mm:ssZ');
const formats = computed(() => [
  timeSaveFormat.value,
  timeFormat.value,
  'HH:mm:ss.SSSZ',
  'HH:mm:ss.SSS',
  'HH:mm:ssZ',
  'HH:mm:ss',
]);
const clockViews = computed(() => explicitClockViews(appliedOptions.value.views));
const useSeconds = computed(() => !!clockViews.value || timeFormat.value.includes('s'));
const pickerIcon = computed(() => appliedOptions.value.pickerIcon ?? icons.current.value.clock);
const parsedValue = computed(() => parseDateTime(cell.value.data, formats.value));
const {
  inputValue: inputModel,
  inputEvents,
  error,
  change,
  discard,
} = useTemporalDraft({
  value: () => cell.value.data,
  displayValue: () => parsedValue.value?.format(timeFormat.value) ?? cell.value.data ?? '',
  path: () => cell.value.path,
  mode: () => 'time',
  editable: () => editable.value,
  displayFormat: () => timeFormat.value,
  saveFormat: () => timeSaveFormat.value,
  onChange: (value) => onChange(value ?? ''),
});
const pickerValue = computed(
  () => parsedValue.value?.format(useSeconds.value ? 'HH:mm:ss' : 'HH:mm') ?? null,
);

const clockBounds = useClockPickerBounds(cell, appliedOptions, 'time', useSeconds);
const clockWindow = computed(() =>
  vuetifyClockWindow(clockBounds.value, vuetifyProps('v-time-picker')),
);

const updatePicker = (value: string | null) => {
  if (!value || !isClockSelectionAllowed(clockBounds.value, value)) return;
  const parsed = parseDateTime(value, useSeconds.value ? 'HH:mm:ss' : 'HH:mm');
  if (!parsed) return;
  discard();
  onChange(parsed.format(timeSaveFormat.value));
};
const closeAfterSelection = (seconds: boolean) => {
  if (seconds === useSeconds.value) showMenu.value = false;
};
</script>
