<template>
  <CellContent :errors="cell.errors">
    <v-text-field
      :id="inputId(cell)"
      :disabled="!cell.enabled"
      :readonly="cell.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? timeFormat"
      :model-value="inputModel"
      :clearable="clearable"
      density="compact"
      hide-details
      v-bind="vuetifyProps('v-text-field')"
      @update:model-value="updateInput"
      @click:clear="onChange('')"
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
          <v-time-picker
            v-if="showMenu"
            :model-value="pickerValue"
            :min="minTime"
            :max="maxTime"
            :use-seconds="useSeconds"
            :format="ampm ? 'ampm' : '24hr'"
            :ampm-in-title="ampm"
            title=""
            v-bind="vuetifyProps('v-time-picker')"
            @update:model-value="updatePicker"
            @update:minute="closeAfterSelection(false)"
            @update:second="closeAfterSelection(true)"
          />
        </v-menu>
      </template>
    </v-text-field>
  </CellContent>
</template>

<script setup lang="ts">
import type { ControlElement, JsonSchema } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { expandLocaleFormat, parseDateTime, useIcons } from '@jsonforms/vue-vuetify';
import { computed, ref } from 'vue';
import { VIcon, VMenu, VTextField, VTimePicker } from 'vuetify/components';
import CellContent from './CellContent.vue';
import { inputId, useVuetifyExtendedCell } from './common';

type FormatSchema = JsonSchema & {
  formatMinimum?: string;
  formatExclusiveMinimum?: string;
  formatMaximum?: string;
  formatExclusiveMaximum?: string;
};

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
const useSeconds = computed(() => timeFormat.value.includes('s'));
const pickerIcon = computed(() => appliedOptions.value.pickerIcon ?? icons.current.value.clock);
const parsedValue = computed(() => parseDateTime(cell.value.data, formats.value));
const inputModel = computed(
  () => parsedValue.value?.format(timeFormat.value) ?? cell.value.data ?? '',
);
const pickerValue = computed(
  () => parsedValue.value?.format(useSeconds.value ? 'HH:mm:ss' : 'HH:mm') ?? null,
);

const schema = computed(() => cell.value.schema as FormatSchema);
const boundary = (value: unknown, exclusive: boolean, minimum: boolean) => {
  if (typeof value !== 'string') return undefined;
  let time = parseDateTime(value, formats.value);
  if (time && exclusive) {
    const amount = minimum ? 1 : -1;
    time = useSeconds.value ? time.add(amount, 'second') : time.add(amount, 'minute');
  }
  return time?.format(useSeconds.value ? 'HH:mm:ss' : 'HH:mm');
};
const minTime = computed(() =>
  boundary(
    schema.value.formatMinimum ?? schema.value.formatExclusiveMinimum,
    schema.value.formatMinimum === undefined,
    true,
  ),
);
const maxTime = computed(() =>
  boundary(
    schema.value.formatMaximum ?? schema.value.formatExclusiveMaximum,
    schema.value.formatMaximum === undefined,
    false,
  ),
);

const updateInput = (value: string | null) => {
  const parsed = parseDateTime(value, timeFormat.value);
  onChange(parsed ? parsed.format(timeSaveFormat.value) : (value ?? ''));
};
const updatePicker = (value: string | null) => {
  const parsed = parseDateTime(value, useSeconds.value ? 'HH:mm:ss' : 'HH:mm');
  onChange(parsed ? parsed.format(timeSaveFormat.value) : (value ?? ''));
};
const closeAfterSelection = (seconds: boolean) => {
  if (seconds === useSeconds.value) showMenu.value = false;
};
</script>
