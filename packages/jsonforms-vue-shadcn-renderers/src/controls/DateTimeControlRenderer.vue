<template>
  <ControlWrapper v-bind="controlWrapper" :styles="styles" :applied-options="appliedOptions">
    <TemporalPicker
      mode="date-time"
      :model-value="control.data"
      :schema="control.schema"
      :id="inputId(control)"
      :path="control.path"
      :input-class="styles.control.input"
      :adornments="appliedOptions"
      :input-props="shadcnProps('Input')"
      :display-format="displayFormat"
      :save-format="saveFormat"
      :formats="dateTimeFormats"
      :placeholder="appliedOptions.placeholder"
      :disabled="isDisabled(control)"
      :readonly="control.readonly"
      :clearable="clearable"
      :invalid="!!control.errors"
      :autofocus="appliedOptions.focus"
      :locale="locale"
      :ampm="ampm"
      :views="appliedOptions.views"
      :show-actions="appliedOptions.showActions === true"
      :restrict="appliedOptions.restrict"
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
import TemporalPicker from '../components/TemporalPicker.vue';
import { determineClearValue, expandLocaleFormat, useShadcnControl } from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { dateTimeFormats, inputId, isDisabled } from './common';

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
const saveFormat = computed(
  () => appliedOptions.value.dateTimeSaveFormat ?? 'YYYY-MM-DDTHH:mm:ssZ',
);
const displayFormat = computed(() =>
  expandLocaleFormat(appliedOptions.value.dateTimeFormat ?? 'L LT'),
);
const locale = computed(() => jsonforms.i18n?.locale ?? 'en-US');
const ampm = computed(() => appliedOptions.value.ampm === true);
const cancelLabel = computed(() => {
  const label = appliedOptions.value.cancelLabel ?? 'Cancel';
  return t.value(label, label);
});
const okLabel = computed(() => {
  const label = appliedOptions.value.okLabel ?? 'OK';
  return t.value(label, label);
});
</script>
