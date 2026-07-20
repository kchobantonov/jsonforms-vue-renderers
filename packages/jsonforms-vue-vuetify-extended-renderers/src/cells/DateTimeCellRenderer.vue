<template>
  <CellContent :errors="cell.errors">
    <v-text-field
      :id="inputId(cell)"
      :disabled="!cell.enabled"
      :readonly="cell.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? dateTimeFormat"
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
          :min-width="mobile ? '290px' : '580px'"
          :disabled="!editable"
          v-bind="vuetifyProps('v-menu')"
        >
          <template #activator="{ props: activatorProps }">
            <v-icon v-bind="activatorProps" tabindex="-1">{{ pickerIcon }}</v-icon>
          </template>

          <v-card v-if="showMenu">
            <v-tabs v-if="mobile" v-model="activeTab">
              <v-tab value="date"><v-icon>$calendar</v-icon></v-tab>
              <v-spacer />
              <v-tab value="time"
                ><v-icon>{{ icons.current.value.clock }}</v-icon></v-tab
              >
            </v-tabs>

            <v-window v-if="mobile" v-model="activeTab">
              <v-window-item value="date">
                <v-date-picker
                  :model-value="pickerDate"
                  :min="minDate"
                  :max="maxDate"
                  title=""
                  v-bind="vuetifyProps('v-date-picker')"
                  @update:model-value="updateDate"
                />
              </v-window-item>
              <v-window-item value="time">
                <v-time-picker
                  :model-value="pickerTime"
                  :min="minTime"
                  :max="maxTime"
                  :use-seconds="useSeconds"
                  :format="ampm ? 'ampm' : '24hr'"
                  :ampm-in-title="ampm"
                  title=""
                  v-bind="vuetifyProps('v-time-picker')"
                  @update:model-value="updateTime"
                  @update:minute="closeAfterSelection(false)"
                  @update:second="closeAfterSelection(true)"
                />
              </v-window-item>
            </v-window>

            <v-row v-else no-gutters>
              <v-col min-width="290px" cols="auto">
                <v-date-picker
                  :model-value="pickerDate"
                  :min="minDate"
                  :max="maxDate"
                  title=""
                  v-bind="vuetifyProps('v-date-picker')"
                  @update:model-value="updateDate"
                />
              </v-col>
              <v-col :min-width="ampm && useSeconds ? '340px' : '290px'" cols="auto">
                <v-time-picker
                  :model-value="pickerTime"
                  :min="minTime"
                  :max="maxTime"
                  :use-seconds="useSeconds"
                  :format="ampm ? 'ampm' : '24hr'"
                  :ampm-in-title="ampm"
                  title=""
                  v-bind="vuetifyProps('v-time-picker')"
                  @update:model-value="updateTime"
                  @update:minute="closeAfterSelection(false)"
                  @update:second="closeAfterSelection(true)"
                />
              </v-col>
            </v-row>
          </v-card>
        </v-menu>
      </template>
    </v-text-field>
  </CellContent>
</template>

<script setup lang="ts">
import type { ControlElement, JsonSchema } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { expandLocaleFormat, parseDateTime, useIcons } from '@jsonforms/vue-vuetify';
import { computed, ref, watch } from 'vue';
import { useDisplay } from 'vuetify';
import {
  VCard,
  VCol,
  VDatePicker,
  VIcon,
  VMenu,
  VRow,
  VSpacer,
  VTab,
  VTabs,
  VTextField,
  VTimePicker,
  VWindow,
  VWindowItem,
} from 'vuetify/components';
import CellContent from './CellContent.vue';
import { inputId, useVuetifyExtendedCell } from './common';

type FormatSchema = JsonSchema & {
  formatMinimum?: string;
  formatExclusiveMinimum?: string;
  formatMaximum?: string;
  formatExclusiveMaximum?: string;
};

const JSON_SCHEMA_DATE_TIME_FORMATS = [
  'YYYY-MM-DDTHH:mm:ss.SSSZ',
  'YYYY-MM-DDTHH:mm:ss.SSS',
  'YYYY-MM-DDTHH:mm:ssZ',
  'YYYY-MM-DDTHH:mm:ss',
];

const props = defineProps(rendererProps<ControlElement>());
const showMenu = ref(false);
const activeTab = ref<'date' | 'time'>('date');
const { mobile } = useDisplay();
const icons = useIcons();
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange, vuetifyProps } =
  useVuetifyExtendedCell(
    useJsonFormsCell(props as RendererProps<ControlElement>),
    (value) => value || '',
  );

const editable = computed(() => cell.value.enabled && !cell.value.readonly);
const ampm = computed(() => appliedOptions.value.ampm === true);
const dateTimeFormat = computed(() =>
  typeof appliedOptions.value.dateTimeFormat === 'string'
    ? (expandLocaleFormat(appliedOptions.value.dateTimeFormat) ??
      appliedOptions.value.dateTimeFormat)
    : (expandLocaleFormat('L LT') ?? 'YYYY-MM-DD HH:mm'),
);
const dateTimeSaveFormat = computed(
  () => appliedOptions.value.dateTimeSaveFormat ?? 'YYYY-MM-DDTHH:mm:ssZ',
);
const formats = computed(() => [
  dateTimeSaveFormat.value,
  dateTimeFormat.value,
  ...JSON_SCHEMA_DATE_TIME_FORMATS,
]);
const useSeconds = computed(() => dateTimeFormat.value.includes('s'));
const pickerIcon = computed(
  () => appliedOptions.value.pickerIcon ?? icons.current.value.calendarClock,
);
const parsedValue = computed(() => parseDateTime(cell.value.data, formats.value));
const inputModel = computed(
  () => parsedValue.value?.format(dateTimeFormat.value) ?? cell.value.data ?? '',
);
const pickerDate = computed(() => parsedValue.value?.toDate() ?? null);
const pickerTime = computed(
  () => parsedValue.value?.format(useSeconds.value ? 'HH:mm:ss' : 'HH:mm') ?? null,
);

const schema = computed(() => cell.value.schema as FormatSchema);
const boundary = (value: unknown, exclusive: boolean, minimum: boolean) => {
  if (typeof value !== 'string') return undefined;
  let dateTime = parseDateTime(value, formats.value);
  if (dateTime && exclusive) {
    const amount = minimum ? 1 : -1;
    dateTime = useSeconds.value ? dateTime.add(amount, 'second') : dateTime.add(amount, 'minute');
  }
  return dateTime;
};
const minimum = computed(() =>
  boundary(
    schema.value.formatMinimum ?? schema.value.formatExclusiveMinimum,
    schema.value.formatMinimum === undefined,
    true,
  ),
);
const maximum = computed(() =>
  boundary(
    schema.value.formatMaximum ?? schema.value.formatExclusiveMaximum,
    schema.value.formatMaximum === undefined,
    false,
  ),
);
const minDate = computed(
  () =>
    (typeof vuetifyProps('v-date-picker').min === 'string'
      ? vuetifyProps('v-date-picker').min
      : minimum.value?.format('YYYY-MM-DD')) as string | undefined,
);
const maxDate = computed(
  () =>
    (typeof vuetifyProps('v-date-picker').max === 'string'
      ? vuetifyProps('v-date-picker').max
      : maximum.value?.format('YYYY-MM-DD')) as string | undefined,
);
const selectedDate = computed(() => parseDateTime(pickerDate.value, undefined));
const minTime = computed(() =>
  selectedDate.value && minimum.value && selectedDate.value.isSame(minimum.value, 'day')
    ? minimum.value.format(useSeconds.value ? 'HH:mm:ss' : 'HH:mm')
    : undefined,
);
const maxTime = computed(() =>
  selectedDate.value && maximum.value && selectedDate.value.isSame(maximum.value, 'day')
    ? maximum.value.format(useSeconds.value ? 'HH:mm:ss' : 'HH:mm')
    : undefined,
);

const updateInput = (value: string | null) => {
  const parsed = parseDateTime(value, dateTimeFormat.value);
  onChange(parsed ? parsed.format(dateTimeSaveFormat.value) : (value ?? ''));
};
const savePickerValue = (dateValue: Date | null, timeValue: string | null) => {
  const date = parseDateTime(dateValue, undefined);
  const time = parseDateTime(
    timeValue ?? (useSeconds.value ? '00:00:00' : '00:00'),
    useSeconds.value ? 'HH:mm:ss' : 'HH:mm',
  );
  if (!date) return;
  const combined = time
    ? date
        .hour(time.hour())
        .minute(time.minute())
        .second(time.second())
        .millisecond(time.millisecond())
    : date;
  onChange(combined.format(dateTimeSaveFormat.value));
};
const updateDate = (value: unknown) => {
  savePickerValue(value as Date | null, pickerTime.value);
  if (mobile.value && value) activeTab.value = 'time';
};
const updateTime = (value: string | null) => {
  savePickerValue(pickerDate.value, value);
};
const closeAfterSelection = (seconds: boolean) => {
  if (seconds === useSeconds.value) showMenu.value = false;
};

watch(showMenu, (show) => {
  if (!show) activeTab.value = 'date';
});
</script>
