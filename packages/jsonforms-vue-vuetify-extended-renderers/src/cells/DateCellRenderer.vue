<template>
  <CellContent :errors="error || cell.errors">
    <TemporalCellField
      v-model:open="showMenu"
      :field-props="fieldProps"
      :menu-props="{ minWidth: '290px', disabled: !editable, ...vuetifyProps('v-menu') }"
    >
      <template #activator="{ props: activatorProps }">
        <VBtn
          v-bind="activatorProps"
          :icon="pickerIcon"
          :disabled="!editable"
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
    </TemporalCellField>
  </CellContent>
</template>

<script setup lang="ts">
import TemporalCellField from './TemporalCellField.vue';
import type { ControlElement } from '@jsonforms/core';
import {
  intersectDatePickerBounds,
  useDatePickerBounds,
  datePickerView,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { rendererProps, useTranslator, type RendererProps } from '@jsonforms/vue';
import { parseDateTime } from '@jsonforms/vue-vuetify';
import { computed, ref, type Ref } from 'vue';
import { VBtn } from 'vuetify/components';
import CalendarViewPicker from '../components/CalendarViewPicker.vue';
import { DateConfirmEdit, provideDateConfirmation } from '../components/DateConfirmEdit';
import CellContent from './CellContent.vue';
import { useVuetifyTemporalCell } from './common';

const props = defineProps(rendererProps<ControlElement>());
const showMenu = ref(false);
const {
  cell,
  fieldProps,
  appliedOptions,
  onChange,
  vuetifyProps,
  error,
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
