<template>
  <CellContent :errors="error || cell.errors">
    <ClearableField
      :id="inputId(cell)"
      :disabled="!cell.enabled"
      :readonly="cell.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? dateTimeFormat"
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
              <v-tab value="time"><v-icon>{{ icons.current.value.clock }}</v-icon></v-tab>
            </v-tabs>

            <component :is="mobile ? VWindow : VRow" v-bind="pickerLayout">
              <component :is="mobile ? VWindowItem : VCol" v-bind="datePanel">
                <CalendarViewPicker
                  :model-value="pickerDate"
                  :view="calendarView"
                  title=""
                  v-bind="vuetifyProps('v-date-picker')"
                  :min="minDate"
                  :max="maxDate"
                  @update:model-value="updateDate"
                />
              </component>
              <component :is="mobile ? VWindowItem : VCol" v-bind="timePanel">
                <ClockViewPicker
                  :model-value="pickerTime"
                  :use-seconds="useSeconds"
                  :views="clockViews"
                  :format="ampm ? 'ampm' : '24hr'"
                  :ampm-in-title="ampm"
                  title=""
                  v-bind="vuetifyProps('v-time-picker')"
                  :min="minTime"
                  :max="maxTime"
                  @update:model-value="updateTime"
                  @update:minute="closeAfterSelection(false)"
                  @update:second="closeAfterSelection(true)"
                />
              </component>
            </component>
            <p v-if="picker.blocked.value" class="px-4 pb-2 text-error" role="status">
              {{
                translate('dateTime.outOfRange', 'Select a date and time within the allowed range.')
              }}
            </p>
            <v-card-actions v-if="showActions" class="justify-end">
              <v-btn @click="showMenu = false">{{
                translate(appliedOptions.cancelLabel ?? 'Cancel')
              }}</v-btn>
              <v-btn :disabled="!picker.changed.value || !picker.eligible.value" @click="confirm">
                {{ translate(appliedOptions.okLabel ?? 'OK') }}
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-menu>
      </template>
    </ClearableField>
  </CellContent>
</template>

<script setup lang="ts">
import ClearableField from '../components/ClearableField.vue';
import type { ControlElement } from '@jsonforms/core';
import { useTranslator } from '@jsonforms/vue';
import { clockCanFinishKey } from '../util/clockViews';
import {
  dateTimePickerDay,
  useDateTimePickerDraft,
  type DateTimeSelection,
} from '../util/dateTimePickerDraft';
import {
  clockCalendarBounds,
  intersectDatePickerBounds,
  useClockPickerBounds,
  explicitClockViews,
  useTemporalDraft,
  datePickerView,
} from '@chobantonov/jsonforms-vue-renderer-common';
import ClockViewPicker from '../components/ClockViewPicker.vue';
import { serializeDateTimePickerSelection, vuetifyClockWindow } from '../util/clockPicker';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { expandLocaleFormat, parseDateTime, useIcons } from '@jsonforms/vue-vuetify';
import { computed, mergeProps, provide, ref, watch } from 'vue';
import { useDisplay } from 'vuetify';
import {
  VBtn,
  VCard,
  VCardActions,
  VCol,
  VIcon,
  VMenu,
  VRow,
  VSpacer,
  VTab,
  VTabs,
  VWindow,
  VWindowItem,
} from 'vuetify/components';
import CalendarViewPicker from '../components/CalendarViewPicker.vue';
import CellContent from './CellContent.vue';
import { inputId, useVuetifyExtendedCell } from './common';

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
const pickerLayout = computed(() =>
  mobile.value
    ? {
        modelValue: activeTab.value,
        'onUpdate:modelValue': (value: 'date' | 'time') => {
          activeTab.value = value;
        },
      }
    : { noGutters: true },
);
const datePanel = computed(() =>
  mobile.value ? { value: 'date' } : { minWidth: '290px', cols: 'auto' },
);
const timePanel = computed(() =>
  mobile.value
    ? { value: 'time' }
    : { minWidth: ampm.value && useSeconds.value ? '340px' : '290px', cols: 'auto' },
);
const dateTimeFormat = computed(() =>
  typeof appliedOptions.value.dateTimeFormat === 'string'
    ? (expandLocaleFormat(appliedOptions.value.dateTimeFormat) ??
      appliedOptions.value.dateTimeFormat)
    : (expandLocaleFormat('L LT') ?? 'YYYY-MM-DD HH:mm'),
);
const dateTimeSaveFormat = computed(
  () => appliedOptions.value.dateTimeSaveFormat ?? 'YYYY-MM-DDTHH:mm:ssZ',
);
const calendarView = computed(() =>
  datePickerView(appliedOptions.value.views, dateTimeFormat.value),
);
const formats = computed(() => [
  dateTimeSaveFormat.value,
  dateTimeFormat.value,
  ...JSON_SCHEMA_DATE_TIME_FORMATS,
]);
const clockViews = computed(() => explicitClockViews(appliedOptions.value.views));
const useSeconds = computed(() => !!clockViews.value || dateTimeFormat.value.includes('s'));
const pickerIcon = computed(
  () => appliedOptions.value.pickerIcon ?? icons.current.value.calendarClock,
);
const parsedValue = computed(() => parseDateTime(cell.value.data, formats.value));
const {
  inputValue: inputModel,
  inputEvents,
  error,
  change,
  discard,
} = useTemporalDraft({
  value: () => cell.value.data,
  displayValue: () => parsedValue.value?.format(dateTimeFormat.value) ?? cell.value.data ?? '',
  path: () => cell.value.path,
  mode: () => 'date-time',
  editable: () => editable.value,
  displayFormat: () => dateTimeFormat.value,
  saveFormat: () => dateTimeSaveFormat.value,
  onChange: (value) => onChange(value ?? ''),
});
const t = useTranslator(true);
const translate = (key: string, fallback = key) => t?.value(key, fallback) ?? fallback;
const showActions = computed(() => appliedOptions.value.showActions === true);
const clockFormat = computed(() => (useSeconds.value ? 'HH:mm:ss' : 'HH:mm'));
const committed = computed<DateTimeSelection>(() => ({
  date: parsedValue.value?.toDate() ?? null,
  time: parsedValue.value?.format(clockFormat.value) ?? null,
}));
const clockBounds = useClockPickerBounds(cell, appliedOptions, 'date-time', useSeconds);
const picker = useDateTimePickerDraft({
  committed,
  bounds: clockBounds,
  active: computed(() => showMenu.value && editable.value),
  path: () => cell.value.path,
  staged: showActions,
  commit: (selection) => {
    if (!showActions.value) savePickerValue(selection);
  },
});
provide(clockCanFinishKey, picker.eligible);
const pickerDate = computed(() => picker.draft.value.date);
const pickerTime = computed(() => picker.draft.value.time);
const calendar = computed(() =>
  intersectDatePickerBounds(clockCalendarBounds(clockBounds.value), vuetifyProps('v-date-picker')),
);
const minDate = computed(() => calendar.value.min);
const maxDate = computed(() => calendar.value.max);
const clockWindow = computed(() =>
  vuetifyClockWindow(
    clockBounds.value,
    vuetifyProps('v-time-picker'),
    dateTimePickerDay(pickerDate.value),
  ),
);
const minTime = computed(() => clockWindow.value.min);
const maxTime = computed(() => clockWindow.value.max);

function savePickerValue(selection: DateTimeSelection) {
  const precision = calendarView.value !== 'day' && !useSeconds.value ? parsedValue.value : null;
  const serialized = serializeDateTimePickerSelection(
    selection,
    clockFormat.value,
    dateTimeSaveFormat.value,
    precision,
  );
  if (serialized === undefined || serialized === cell.value.data) return;
  discard();
  onChange(serialized);
}

function updateDate(value: unknown) {
  picker.draft.value.date = value as Date | null;
  if (mobile.value && value) activeTab.value = 'time';
}
function updateTime(value: string | null) {
  picker.draft.value.time = value;
}
function closeAfterSelection(seconds: boolean) {
  if (!showActions.value && seconds === useSeconds.value && picker.eligible.value)
    showMenu.value = false;
}
function confirm() {
  if (!picker.eligible.value) return;
  savePickerValue(picker.draft.value);
  showMenu.value = false;
}

watch(showMenu, (show) => {
  if (!show) activeTab.value = 'date';
});
</script>
