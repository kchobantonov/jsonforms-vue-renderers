<template>
  <CellContent :errors="cell.errors">
    <v-text-field
      :id="inputId(cell)"
      v-model="inputModel"
      :disabled="isInputDisabled(cell)"
      :readonly="cell.readonly"
      :placeholder="appliedOptions.placeholder ?? 'P1Y2M3DT4H5M6S'"
      :clearable="clearable"
      density="compact"
      hide-details
      v-bind="vuetifyProps('v-text-field')"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <template #prepend-inner>
        <v-menu
          v-model="showMenu"
          :close-on-content-click="false"
          transition="scale-transition"
          :min-width="290"
          width="auto"
          :disabled="isInputDisabled(cell)"
          v-bind="vuetifyProps('v-menu')"
        >
          <template #activator="{ props: activatorProps }">
            <v-icon v-bind="activatorProps" tabindex="-1">{{ pickerIcon }}</v-icon>
          </template>
          <v-card :min-width="mdAndUp ? 600 : 290">
            <v-card-text>
              <v-row>
                <v-col>
                  <v-number-input
                    v-model="draft.weeks"
                    clearable
                    control-variant="stacked"
                    :label="t('Weeks', 'Weeks')"
                    :min="0"
                    :disabled="otherPartHasValue"
                  />
                </v-col>
              </v-row>
              <v-row>
                <v-col v-for="field in dateFields" :key="field.key" cols="12" md="4">
                  <v-number-input
                    v-model="draft[field.key]"
                    clearable
                    control-variant="stacked"
                    :label="t(field.label, field.label)"
                    :min="0"
                    :max="field.max"
                    :disabled="weekHasValue"
                  />
                </v-col>
              </v-row>
              <v-row>
                <v-col v-for="field in timeFields" :key="field.key" cols="12" md="4">
                  <v-number-input
                    v-model="draft[field.key]"
                    clearable
                    control-variant="stacked"
                    :label="t(field.label, field.label)"
                    :min="0"
                    :max="field.max"
                    :disabled="weekHasValue"
                  />
                </v-col>
              </v-row>
            </v-card-text>
            <v-card-actions class="d-flex justify-end">
              <v-btn @click="cancel">{{ cancelLabel }}</v-btn>
              <v-btn color="primary" @click="confirm">{{ okLabel }}</v-btn>
            </v-card-actions>
          </v-card>
        </v-menu>
      </template>
    </v-text-field>
  </CellContent>
</template>

<script setup lang="ts">
import type { ControlElement } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, useTranslator, type RendererProps } from '@jsonforms/vue';
import { determineClearValue, type IconValue } from '@jsonforms/vue-vuetify';
import { computed, reactive, ref, watch } from 'vue';
import { useDisplay } from 'vuetify';
import {
  VBtn,
  VCard,
  VCardActions,
  VCardText,
  VCol,
  VIcon,
  VMenu,
  VNumberInput,
  VRow,
  VTextField,
} from 'vuetify/components';
import { useIcons } from '../icons';
import CellContent from './CellContent.vue';
import { inputId, isInputDisabled, useVuetifyExtendedCell } from './common';

type DurationKey = 'years' | 'months' | 'weeks' | 'days' | 'hours' | 'minutes' | 'seconds';
type DurationParts = Record<DurationKey, number | null | undefined>;

const emptyDuration = (): DurationParts => ({
  years: undefined,
  months: undefined,
  weeks: undefined,
  days: undefined,
  hours: undefined,
  minutes: undefined,
  seconds: undefined,
});

const parseDuration = (duration: unknown): DurationParts => {
  const result = emptyDuration();
  if (typeof duration !== 'string') return result;
  const match = duration.match(
    /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/,
  );
  if (match?.[1]) result.years = Number(match[1]);
  if (match?.[2]) result.months = Number(match[2]);
  if (match?.[3]) result.weeks = Number(match[3]);
  if (match?.[4]) result.days = Number(match[4]);
  if (match?.[5]) result.hours = Number(match[5]);
  if (match?.[6]) result.minutes = Number(match[6]);
  if (match?.[7]) result.seconds = Number(match[7]);
  return result;
};

const formatDuration = (parts: DurationParts): string => {
  if (parts.weeks !== undefined && parts.weeks !== null) return `P${parts.weeks}W`;
  const datePart = [
    parts.years !== undefined && parts.years !== null ? `${parts.years}Y` : '',
    parts.months !== undefined && parts.months !== null ? `${parts.months}M` : '',
    parts.days !== undefined && parts.days !== null ? `${parts.days}D` : '',
  ].join('');
  const timePart = [
    parts.hours !== undefined && parts.hours !== null ? `${parts.hours}H` : '',
    parts.minutes !== undefined && parts.minutes !== null ? `${parts.minutes}M` : '',
    parts.seconds !== undefined && parts.seconds !== null ? `${parts.seconds}S` : '',
  ].join('');
  return datePart || timePart ? `P${datePart}${timePart ? `T${timePart}` : ''}` : '';
};

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const t = useTranslator();
const { mdAndUp } = useDisplay();
const icons = useIcons();
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange, vuetifyProps } =
  useVuetifyExtendedCell(
    useJsonFormsCell(props as RendererProps<ControlElement>),
    (value) => value || clearValue,
  );
const showMenu = ref(false);
const draft = reactive<DurationParts>(emptyDuration());
const dateFields: Array<{ key: DurationKey; label: string; max?: number }> = [
  { key: 'years', label: 'Years' },
  { key: 'months', label: 'Months', max: 11 },
  { key: 'days', label: 'Days' },
];
const timeFields: Array<{ key: DurationKey; label: string; max?: number }> = [
  { key: 'hours', label: 'Hours', max: 23 },
  { key: 'minutes', label: 'Minutes', max: 59 },
  { key: 'seconds', label: 'Seconds', max: 59 },
];

const pickerIcon = computed<IconValue>(() =>
  typeof appliedOptions.value.pickerIcon === 'string'
    ? appliedOptions.value.pickerIcon
    : icons.current.value.timer,
);
const weekHasValue = computed(() => draft.weeks !== undefined && draft.weeks !== null);
const otherPartHasValue = computed(() =>
  [...dateFields, ...timeFields].some(
    (field) => draft[field.key] !== undefined && draft[field.key] !== null,
  ),
);
const cancelLabel = computed(() => {
  const label =
    typeof appliedOptions.value.cancelLabel === 'string'
      ? appliedOptions.value.cancelLabel
      : 'Cancel';
  return t.value(label, label) ?? label;
});
const okLabel = computed(() => {
  const label =
    typeof appliedOptions.value.okLabel === 'string' ? appliedOptions.value.okLabel : 'OK';
  return t.value(label, label) ?? label;
});
const inputModel = computed({
  get: () => (typeof cell.value.data === 'string' ? cell.value.data : ''),
  set: (value: string | null) => onChange(value),
});

watch(showMenu, (value) => {
  if (value) Object.assign(draft, parseDuration(cell.value.data));
});

const cancel = () => {
  Object.assign(draft, parseDuration(cell.value.data));
  showMenu.value = false;
};
const confirm = () => {
  onChange(formatDuration(draft));
  showMenu.value = false;
};
</script>
