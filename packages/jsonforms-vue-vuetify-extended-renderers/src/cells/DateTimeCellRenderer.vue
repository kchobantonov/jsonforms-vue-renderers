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
          :disabled="pickerDisabled"
          v-bind="vuetifyProps('v-menu')"
        >
          <template #activator="{ props: activatorProps }">
            <VBtn v-bind="mergeProps(activatorProps, pickerButton)" />
          </template>

          <v-card v-if="showMenu">
            <v-tabs v-if="mobile" v-model="activeTab">
              <v-tab value="date" :aria-label="translate('dateTime.dateTab', 'Date')">
                <v-icon>$calendar</v-icon>
              </v-tab>
              <v-tab value="time" :aria-label="translate('dateTime.timeTab', 'Time')">
                <v-icon>{{ icons.current.value.clock }}</v-icon>
              </v-tab>
            </v-tabs>

            <component :is="pickerLayoutComponent" v-bind="pickerLayout">
              <component :is="pickerPanelComponent" v-bind="datePanel">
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
              <component :is="pickerPanelComponent" v-bind="timePanel">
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
            <p v-if="picker.showRangeFeedback.value" class="px-4 pb-2 text-error" role="status">
              {{
                translate('dateTime.outOfRange', 'Select a date and time within the allowed range.')
              }}
            </p>
            <v-card-actions v-if="showActions" class="justify-end">
              <v-btn @click="showMenu = false">{{
                translate(appliedOptions.cancelLabel ?? 'Cancel')
              }}</v-btn>
              <v-btn :disabled="!canConfirm" @click="confirm">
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
import { clockCanFinishKey, provideClockDraftPending } from '../util/clockViews';
import {
  dateTimePickerDay,
  dateTimeSelectionGuard,
  useDateTimePickerDraft,
  type DateTimeSelection,
} from '../util/dateTimePickerDraft';
import { useCalendarAvailability } from '../util/allowedCalendarDates';
import {
  clockCalendarBounds,
  intersectDatePickerBounds,
  useClockPickerBounds,
  explicitClockViews,
  datePickerView,
} from '@chobantonov/jsonforms-vue-renderer-common';
import ClockViewPicker from '../components/ClockViewPicker.vue';
import { serializeDateTimePickerSelection, vuetifyClockWindow } from '../util/clockPicker';
import { rendererProps, type RendererProps } from '@jsonforms/vue';
import { useIcons } from '@jsonforms/vue-vuetify';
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
  VTab,
  VTabs,
  VWindow,
  VWindowItem,
} from 'vuetify/components';
import CalendarViewPicker from '../components/CalendarViewPicker.vue';
import CellContent from './CellContent.vue';
import { inputId, useVuetifyTemporalCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const showMenu = ref(false);
const activeTab = ref<'date' | 'time'>('date');
const { mobile } = useDisplay();
const icons = useIcons();
const {
  cell,
  appliedOptions,
  clearable,
  handleBlur,
  handleFocus,
  onChange,
  vuetifyProps,
  inputValue: inputModel,
  inputEvents,
  error,
  change,
  discard,
  display: dateTimeFormat,
  save: dateTimeSaveFormat,
  editable,
  parsedValue,
} = useVuetifyTemporalCell(props as RendererProps<ControlElement>, 'date-time');
const ampm = computed(() => appliedOptions.value.ampm === true);
const pickerLayoutComponent = computed(() => (mobile.value ? VWindow : VRow));
const pickerPanelComponent = computed(() => (mobile.value ? VWindowItem : VCol));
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
const calendarView = computed(() =>
  datePickerView(appliedOptions.value.views, dateTimeFormat.value),
);
const clockViews = computed(() => explicitClockViews(appliedOptions.value.views));
const useSeconds = computed(() => !!clockViews.value || dateTimeFormat.value.includes('s'));
const pickerIcon = computed(
  () => appliedOptions.value.pickerIcon ?? icons.current.value.calendarClock,
);
const t = useTranslator(true);
const translate = (key: string, fallback = key) => t?.value(key, fallback) ?? fallback;
const pickerDisabled = computed(() => !editable.value);
const pickerButton = computed(() => ({
  icon: pickerIcon.value,
  disabled: pickerDisabled.value,
  variant: 'text' as const,
  size: 'small',
  'aria-label': translate('dateTime.choose', 'Choose date and time'),
}));
const showActions = computed(() => appliedOptions.value.showActions === true);
const clockFormat = computed(() => (useSeconds.value ? 'HH:mm:ss' : 'HH:mm'));
const committed = computed<DateTimeSelection>(() => ({
  date: parsedValue.value?.toDate() ?? null,
  time: parsedValue.value?.format(clockFormat.value) ?? null,
}));
const clockBounds = useClockPickerBounds(cell, appliedOptions, 'date-time', useSeconds);
const calendar = computed(() =>
  intersectDatePickerBounds(clockCalendarBounds(clockBounds.value), vuetifyProps('v-date-picker')),
);
const allowsDate = useCalendarAvailability(
  calendar,
  () => vuetifyProps('v-date-picker').allowedDates,
);
const allowsSelection = dateTimeSelectionGuard(
  clockBounds,
  allowsDate,
  () => vuetifyProps('v-time-picker'),
  () => parsedValue.value,
);
const picker = useDateTimePickerDraft({
  committed,
  allows: allowsSelection,
  active: computed(() => showMenu.value && editable.value),
  path: () => cell.value.path,
  staged: showActions,
  commit: (selection) => {
    if (!showActions.value) savePickerValue(selection);
  },
});
provide(clockCanFinishKey, picker.eligible);
const clockDraftPending = provideClockDraftPending(showActions);
const canConfirm = computed(
  () => picker.changed.value && picker.eligible.value && !clockDraftPending.value,
);
const pickerDate = computed(() => picker.draft.value.date);
const pickerTime = computed(() => picker.draft.value.time);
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
  if (!editable.value || !allowsSelection(selection)) return;
  const precision = calendarView.value !== 'day' && !useSeconds.value ? parsedValue.value : null;
  const serialized = serializeDateTimePickerSelection(
    selection,
    clockFormat.value,
    dateTimeSaveFormat.value,
    precision,
    parsedValue.value,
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
  if (!canConfirm.value || !editable.value) return;
  savePickerValue(picker.draft.value);
  showMenu.value = false;
}

watch(showMenu, (show) => {
  if (!show) activeTab.value = 'date';
});
</script>
