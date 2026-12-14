<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <TemporalPicker
      mode="date"
      :model-value="control.data"
      :schema="control.schema"
      :calendar-bounds="calendarBounds"
      :id="inputId(control)"
      :path="control.path"
      :input-class="styles.control.input"
      :adornments="appliedOptions"
      :input-props="shadcnProps('Input')"
      :display-format="displayFormat"
      :views="appliedOptions.views"
      :save-format="saveFormat"
      :formats="dateFormats"
      :placeholder="appliedOptions.placeholder"
      :disabled="isDisabled(control)"
      :readonly="control.readonly"
      :clearable="clearable"
      :invalid="!!control.errors"
      :autofocus="appliedOptions.focus"
      :locale="locale"
      :show-actions="appliedOptions.showActions === true"
      :cancel-label="cancelLabel"
      :ok-label="okLabel"
      @update:model-value="onChange"
      @focus="handleFocus"
      @blur="handleBlur"
    />
  </ControlWrapper>
</template>

<script setup lang="ts">
import { type ControlElement } from '@jsonforms/core';
import {
  rendererProps,
  useJsonForms,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import { computed } from 'vue';
import { useDatePickerBounds } from '@chobantonov/jsonforms-vue-renderer-common';
import TemporalPicker from '../components/TemporalPicker.vue';
import { determineClearValue, expandLocaleFormat, useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { dateFormats, inputId, isDisabled } from './common';

const props = defineProps(rendererProps<ControlElement>());
const clearValue = determineClearValue('');
const jsonforms = useJsonForms();
const t = useTranslator();
const {
  control,
  clearable,
  appliedOptions,
  shadcnProps,
  controlWrapper,
  handleBlur,
  handleFocus,
  onChange,
  styles,
} = useShadcnControl(
  useJsonFormsControl(props as RendererProps<ControlElement>),
  (value) => value || clearValue,
);
const calendarBounds = useDatePickerBounds(control, appliedOptions);
const saveFormat = computed(() => appliedOptions.value.dateSaveFormat ?? 'YYYY-MM-DD');
const displayFormat = computed(() => expandLocaleFormat(appliedOptions.value.dateFormat ?? 'L'));
const locale = computed(() => jsonforms.i18n?.locale ?? 'en-US');
const cancelLabel = computed(() => {
  const label = appliedOptions.value.cancelLabel ?? 'Cancel';
  return t.value(label, label);
});
const okLabel = computed(() => {
  const label = appliedOptions.value.okLabel ?? 'OK';
  return t.value(label, label);
});
</script>
