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
        </v-menu>
      </template>
    </ClearableField>
  </CellContent>
</template>

<script setup lang="ts">
import ClearableField from '../components/ClearableField.vue';
import type { ControlElement } from '@jsonforms/core';
import {
  useClockPickerBounds,
  explicitClockViews,
} from '@chobantonov/jsonforms-vue-renderer-common';
import ClockViewPicker from '../components/ClockViewPicker.vue';
import { provideTimeConfirmation, TimeConfirmEdit } from '../components/TimeConfirmEdit';
import { vuetifyClockWindow } from '../util/clockPicker';
import { rendererProps, useTranslator, type RendererProps } from '@jsonforms/vue';
import { parseDateTime, useIcons } from '@jsonforms/vue-vuetify';
import { computed, mergeProps, ref } from 'vue';
import { VBtn, VMenu } from 'vuetify/components';
import CellContent from './CellContent.vue';
import { inputId, useVuetifyTemporalCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const showMenu = ref(false);
const t = useTranslator();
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
  display: timeFormat,
  save: timeSaveFormat,
  editable,
  parsedValue,
} = useVuetifyTemporalCell(props as RendererProps<ControlElement>, 'time');
const ampm = computed(() => appliedOptions.value.ampm === true);
const clockViews = computed(() => explicitClockViews(appliedOptions.value.views));
const useSeconds = computed(() => !!clockViews.value || timeFormat.value.includes('s'));
const showActions = computed(() => appliedOptions.value.showActions === true);
const okLabel = computed(() => appliedOptions.value.okLabel ?? 'OK');
const cancelLabel = computed(() => appliedOptions.value.cancelLabel ?? 'Cancel');
const pickerIcon = computed(() => appliedOptions.value.pickerIcon ?? icons.current.value.clock);
const pickerValue = computed(
  () => parsedValue.value?.format(useSeconds.value ? 'HH:mm:ss' : 'HH:mm') ?? null,
);

const clockBounds = useClockPickerBounds(cell, appliedOptions, 'time', useSeconds);
const { pending: clockDraftPending, allows } = provideTimeConfirmation(
  showActions,
  clockBounds,
  () => vuetifyProps('v-time-picker'),
);
const clockWindow = computed(() =>
  vuetifyClockWindow(clockBounds.value, vuetifyProps('v-time-picker')),
);

const updatePicker = (value: string | null) => {
  if (!editable.value || !value || !allows(value)) return false;
  const parsed = parseDateTime(value, useSeconds.value ? 'HH:mm:ss' : 'HH:mm');
  if (!parsed) return false;
  discard();
  onChange(parsed.format(timeSaveFormat.value));
  return true;
};
const applyPicker = (value: string | null) => {
  if (!clockDraftPending.value && updatePicker(value)) showMenu.value = false;
};
const closeAfterSelection = (seconds: boolean) => {
  if (!showActions.value && seconds === useSeconds.value) showMenu.value = false;
};
</script>
