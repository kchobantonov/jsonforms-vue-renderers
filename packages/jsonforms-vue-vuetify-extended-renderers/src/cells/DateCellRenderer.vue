<template>
  <CellContent :errors="error || cell.errors">
    <ClearableField
      :id="inputId(cell)"
      :disabled="!cell.enabled"
      :readonly="cell.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? dateFormat"
      :model-value="inputModel"
      :clearable="clearable"
      density="compact"
      hide-details
      v-bind="mergeProps(inputEvents, vuetifyProps('v-text-field'))"
      :aria-invalid="!!(error || cell.errors)"
      @update:model-value="change"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <template #prepend-inner>
        <v-menu
          v-model="showMenu"
          :close-on-content-click="false"
          transition="scale-transition"
          min-width="290px"
          :disabled="!editable"
          v-bind="vuetifyProps('v-menu')"
        >
          <template #activator="{ props: activatorProps }">
            <VBtn
              v-bind="activatorProps"
              :icon="pickerIcon"
              variant="text"
              size="small"
              aria-label="Choose date"
            />
          </template>
          <CalendarViewPicker
            v-if="showMenu"
            :model-value="pickerValue"
            :view="calendarView"
            title=""
            v-bind="vuetifyProps('v-date-picker')"
            :min="bounds.min"
            :max="bounds.max"
            @update:model-value="updatePicker"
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
  intersectDatePickerBounds,
  isPickerDateAllowed,
  parseTemporalText,
  useDatePickerBounds,
  useTemporalDraft,
  datePickerView,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { determineClearValue, expandLocaleFormat, parseDateTime } from '@jsonforms/vue-vuetify';
import { computed, mergeProps, ref } from 'vue';
import { VBtn, VMenu } from 'vuetify/components';
import CalendarViewPicker from '../components/CalendarViewPicker.vue';
import CellContent from './CellContent.vue';
import { inputId, useVuetifyExtendedCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const showMenu = ref(false);
const clearValue = determineClearValue('');
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange, vuetifyProps } =
  useVuetifyExtendedCell(useJsonFormsCell(props as RendererProps<ControlElement>));

const editable = computed(() => cell.value.enabled && !cell.value.readonly);
const dateFormat = computed(() =>
  typeof appliedOptions.value.dateFormat === 'string'
    ? (expandLocaleFormat(appliedOptions.value.dateFormat) ?? appliedOptions.value.dateFormat)
    : (expandLocaleFormat('L') ?? 'YYYY-MM-DD'),
);
const dateSaveFormat = computed(() => appliedOptions.value.dateSaveFormat ?? 'YYYY-MM-DD');
const calendarView = computed(() => datePickerView(appliedOptions.value.views, dateFormat.value));
const formats = computed(() => [dateSaveFormat.value, dateFormat.value, 'YYYY-MM-DD']);
const pickerIcon = computed(() => appliedOptions.value.pickerIcon ?? '$calendar');
const parsedValue = computed(() =>
  formats.value.map((format) => parseTemporalText(cell.value.data, format)).find(Boolean),
);
const {
  inputValue: inputModel,
  inputEvents,
  error,
  change,
  discard,
} = useTemporalDraft({
  value: () => cell.value.data,
  displayValue: () => parsedValue.value?.format(dateFormat.value) ?? cell.value.data ?? '',
  path: () => cell.value.path,
  mode: () => 'date',
  editable: () => editable.value,
  displayFormat: () => dateFormat.value,
  saveFormat: () => dateSaveFormat.value,
  onChange: (value) => onChange(value ?? clearValue),
});
const pickerValue = computed(() => parsedValue.value?.toDate() ?? null);

const schemaBounds = useDatePickerBounds(cell, appliedOptions);
const bounds = computed(() =>
  intersectDatePickerBounds(schemaBounds.value, vuetifyProps('v-date-picker')),
);

const updatePicker = (value: unknown) => {
  const parsed = parseDateTime(value as Date | string | null, undefined);
  if (!parsed || !isPickerDateAllowed(parsed.format('YYYY-MM-DD'), bounds.value)) return;
  discard();
  onChange(parsed.format(dateSaveFormat.value));
  showMenu.value = false;
};
</script>
