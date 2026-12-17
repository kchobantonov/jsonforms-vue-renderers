<template>
  <CellContent :errors="error || cell.errors">
    <TemporalCellField
      v-model:open="showMenu"
      :field-props="fieldProps"
      :menu-props="{
        minWidth: ampm && useSeconds ? '340px' : '290px',
        disabled: !editable,
        ...vuetifyProps('v-menu'),
      }"
    >
      <template #activator="{ props: activatorProps }">
        <VBtn
          v-bind="activatorProps"
          :icon="pickerIcon"
          :disabled="!editable"
          variant="text"
          size="small"
          :aria-label="t('time.choose', 'Choose time')"
        />
      </template>
      <TimeConfirmEdit
        v-if="showMenu"
        v-slot="{ model, actions }"
        :model-value="pickerValue"
        :hide-actions="!showActions"
        :ok-text="t(okLabel, okLabel)"
        :cancel-text="t(cancelLabel, cancelLabel)"
        @save="applyPicker"
        @cancel="showMenu = false"
      >
        <ClockViewPicker
          :model-value="showActions ? model.value : pickerValue"
          :use-seconds="useSeconds"
          :views="clockViews"
          :format="ampm ? 'ampm' : '24hr'"
          :ampm-in-title="ampm"
          title=""
          v-bind="vuetifyProps('v-time-picker')"
          :min="clockWindow.min"
          :max="clockWindow.max"
          @update:model-value="
            (value) => {
              if (showActions) model.value = value;
              else updatePicker(value);
            }
          "
          @update:minute="closeAfterSelection(false)"
          @update:second="closeAfterSelection(true)"
        >
          <template v-if="showActions" #actions>
            <component :is="actions" />
          </template>
        </ClockViewPicker>
      </TimeConfirmEdit>
    </TemporalCellField>
  </CellContent>
</template>

<script setup lang="ts">
import TemporalCellField from './TemporalCellField.vue';
import type { ControlElement } from '@jsonforms/core';
import {
  readClockPickerValue,
  formatClockPickerValue,
  useClockPickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';
import ClockViewPicker from '../components/ClockViewPicker.vue';
import { provideTimeConfirmation, TimeConfirmEdit } from '../components/TimeConfirmEdit';
import { parseAllowedClockSelection, vuetifyClockWindow } from '../util/clockPicker';
import { useClockPickerViews } from '../util/clockViews';
import { rendererProps, useTranslator, type RendererProps } from '@jsonforms/vue';
import { useIcons } from '@jsonforms/vue-vuetify';
import { computed, ref } from 'vue';
import { VBtn } from 'vuetify/components';
import CellContent from './CellContent.vue';
import { useVuetifyTemporalCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const showMenu = ref(false);
const t = useTranslator();
const icons = useIcons();
const {
  cell,
  fieldProps,
  appliedOptions,
  onChange,
  vuetifyProps,
  error,
  discard,
  display: timeFormat,
  save: timeSaveFormat,
  editable,
  parsedValue,
} = useVuetifyTemporalCell(props as RendererProps<ControlElement>, 'time');
const ampm = computed(() => appliedOptions.value.ampm === true);
const { clockViews, useSeconds } = useClockPickerViews(appliedOptions, timeFormat);
const showActions = computed(() => appliedOptions.value.showActions === true);
const okLabel = computed(() => appliedOptions.value.okLabel ?? 'OK');
const cancelLabel = computed(() => appliedOptions.value.cancelLabel ?? 'Cancel');
const pickerIcon = computed(() => appliedOptions.value.pickerIcon ?? icons.current.value.clock);
const clockFormat = computed(() => (useSeconds.value ? 'HH:mm:ss' : 'HH:mm'));
const pickerValue = computed(
  () =>
    readClockPickerValue(
      cell.value.data,
      timeSaveFormat.value,
      clockBounds.value.offset,
      () => parsedValue.value,
    )?.format(clockFormat.value) ?? null,
);

const clockBounds = useClockPickerBounds(
  cell,
  appliedOptions,
  'time',
  useSeconds,
  timeSaveFormat,
  timeFormat,
);
const { pending: clockDraftPending, allows } = provideTimeConfirmation(
  showActions,
  clockBounds,
  () => vuetifyProps('v-time-picker'),
);
const clockWindow = computed(() =>
  vuetifyClockWindow(clockBounds.value, vuetifyProps('v-time-picker')),
);

const updatePicker = (value: string | null) => {
  if (!editable.value) return false;
  const parsed = parseAllowedClockSelection(
    value,
    clockFormat.value,
    allows,
    clockBounds.value.millisecond ?? 0,
    clockBounds.value.offset,
  );
  if (!parsed) return false;
  discard();
  onChange(formatClockPickerValue(parsed, timeSaveFormat.value, clockBounds.value.offset));
  return true;
};
const applyPicker = (value: string | null) => {
  if (!clockDraftPending.value && updatePicker(value)) showMenu.value = false;
};
const closeAfterSelection = (seconds: boolean) => {
  if (!showActions.value && seconds === useSeconds.value) showMenu.value = false;
};
</script>
