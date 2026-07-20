<template>
  <CellContent :errors="cell.errors">
    <v-text-field
      :id="inputId(cell)"
      :disabled="!cell.enabled"
      :readonly="cell.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? dateFormat"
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
          min-width="290px"
          :disabled="!editable"
          v-bind="vuetifyProps('v-menu')"
        >
          <template #activator="{ props: activatorProps }">
            <v-icon v-bind="activatorProps" tabindex="-1">{{ pickerIcon }}</v-icon>
          </template>
          <v-date-picker
            v-if="showMenu"
            :model-value="pickerValue"
            :min="minDate"
            :max="maxDate"
            title=""
            v-bind="vuetifyProps('v-date-picker')"
            @update:model-value="updatePicker"
          />
        </v-menu>
      </template>
    </v-text-field>
  </CellContent>
</template>

<script setup lang="ts">
import type { ControlElement, JsonSchema } from '@jsonforms/core';
import { rendererProps, useJsonFormsCell, type RendererProps } from '@jsonforms/vue';
import { expandLocaleFormat, parseDateTime } from '@jsonforms/vue-vuetify';
import { computed, ref } from 'vue';
import { VDatePicker, VIcon, VMenu, VTextField } from 'vuetify/components';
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
const { cell, appliedOptions, clearable, handleBlur, handleFocus, onChange, vuetifyProps } =
  useVuetifyExtendedCell(
    useJsonFormsCell(props as RendererProps<ControlElement>),
    (value) => value || '',
  );

const editable = computed(() => cell.value.enabled && !cell.value.readonly);
const dateFormat = computed(() =>
  typeof appliedOptions.value.dateFormat === 'string'
    ? (expandLocaleFormat(appliedOptions.value.dateFormat) ?? appliedOptions.value.dateFormat)
    : (expandLocaleFormat('L') ?? 'YYYY-MM-DD'),
);
const dateSaveFormat = computed(() => appliedOptions.value.dateSaveFormat ?? 'YYYY-MM-DD');
const formats = computed(() => [dateSaveFormat.value, dateFormat.value, 'YYYY-MM-DD']);
const pickerIcon = computed(() => appliedOptions.value.pickerIcon ?? '$calendar');
const parsedValue = computed(() => parseDateTime(cell.value.data, formats.value));
const inputModel = computed(
  () => parsedValue.value?.format(dateFormat.value) ?? cell.value.data ?? '',
);
const pickerValue = computed(() => parsedValue.value?.toDate() ?? null);

const schema = computed(() => cell.value.schema as FormatSchema);
const minDate = computed(() => {
  if (typeof schema.value.formatMinimum === 'string') return schema.value.formatMinimum;
  const value = schema.value.formatExclusiveMinimum;
  const date =
    typeof value === 'string' ? parseDateTime(value, formats.value)?.add(1, 'day') : undefined;
  return date?.format('YYYY-MM-DD');
});
const maxDate = computed(() => {
  if (typeof schema.value.formatMaximum === 'string') return schema.value.formatMaximum;
  const value = schema.value.formatExclusiveMaximum;
  const date =
    typeof value === 'string' ? parseDateTime(value, formats.value)?.subtract(1, 'day') : undefined;
  return date?.format('YYYY-MM-DD');
});

const updateInput = (value: string | null) => {
  const parsed = parseDateTime(value, dateFormat.value);
  onChange(parsed ? parsed.format(dateSaveFormat.value) : (value ?? ''));
};
const updatePicker = (value: unknown) => {
  const parsed = parseDateTime(value as Date | string | null, undefined);
  onChange(parsed ? parsed.format(dateSaveFormat.value) : '');
  showMenu.value = false;
};
</script>
