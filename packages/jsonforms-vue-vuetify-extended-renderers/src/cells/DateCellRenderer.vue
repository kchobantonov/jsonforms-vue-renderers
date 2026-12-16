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
              :aria-label="translate('date.choose', 'Choose date')"
            />
          </template>
          <DateConfirmEdit
            v-if="showMenu"
            v-slot="{ model, actions, describedBy }"
            :model-value="pickerValue"
            :ok-text="translate(okLabel, okLabel)"
            :cancel-text="translate(cancelLabel, cancelLabel)"
            @save="updatePicker"
            @cancel="showMenu = false"
          >
            <CalendarViewPicker
              :model-value="showActions ? model.value : pickerValue"
              :view="calendarView"
              title=""
              v-bind="vuetifyProps('v-date-picker')"
              :min="bounds.min"
              :max="bounds.max"
              :aria-describedby="describedBy"
              @update:model-value="(value) => choosePickerDate(value, model)"
            >
              <template v-if="showActions" #actions>
                <component :is="actions" />
              </template>
            </CalendarViewPicker>
          </DateConfirmEdit>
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
  useDatePickerBounds,
  datePickerView,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { rendererProps, useTranslator, type RendererProps } from '@jsonforms/vue';
import { parseDateTime } from '@jsonforms/vue-vuetify';
import { computed, mergeProps, ref, type Ref } from 'vue';
import { VBtn, VMenu } from 'vuetify/components';
import CalendarViewPicker from '../components/CalendarViewPicker.vue';
import { DateConfirmEdit, provideDateConfirmation } from '../components/DateConfirmEdit';
import CellContent from './CellContent.vue';
import { inputId, useVuetifyTemporalCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const showMenu = ref(false);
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
  display: dateFormat,
  save: dateSaveFormat,
  editable,
  parsedValue,
} = useVuetifyTemporalCell(props as RendererProps<ControlElement>, 'date');
const calendarView = computed(() => datePickerView(appliedOptions.value.views, dateFormat.value));
const t = useTranslator();
const translate = (key: string, fallback: string) => t.value(key, fallback);
const showActions = computed(() => appliedOptions.value.showActions === true);
const okLabel = computed(() => appliedOptions.value.okLabel ?? 'OK');
const cancelLabel = computed(() => appliedOptions.value.cancelLabel ?? 'Cancel');
const pickerIcon = computed(() => appliedOptions.value.pickerIcon ?? '$calendar');
const pickerValue = computed(() => parsedValue.value?.toDate() ?? null);

const schemaBounds = useDatePickerBounds(cell, appliedOptions);
const bounds = computed(() =>
  intersectDatePickerBounds(schemaBounds.value, vuetifyProps('v-date-picker')),
);
const allowsPickerDate = provideDateConfirmation(
  bounds,
  showActions,
  () => vuetifyProps('v-date-picker').allowedDates,
);

function choosePickerDate(value: unknown, model: Ref<Date | null>) {
  if (showActions.value) {
    model.value = parseDateTime(value as Date | string | null, undefined)?.toDate() ?? null;
    return;
  }
  updatePicker(value);
}

const updatePicker = (value: unknown) => {
  const parsed = parseDateTime(value as Date | string | null, undefined);
  if (!editable.value || !parsed || !allowsPickerDate(parsed.format('YYYY-MM-DD'))) return;
  discard();
  onChange(parsed.format(dateSaveFormat.value));
  showMenu.value = false;
};
</script>
