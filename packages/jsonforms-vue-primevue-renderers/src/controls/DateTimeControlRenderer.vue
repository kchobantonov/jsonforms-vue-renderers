<template>
  <control-wrapper
    v-bind="controlWrapper"
    :styles="styles"
    :isFocused="isFocused"
    :appliedOptions="appliedOptions"
  >
    <DatePicker
      v-disabled-icon-focus
      :id="control.id + '-input'"
      :class="styles.control.input"
      :disabled="!control.enabled || control.readonly"
      :autofocus="appliedOptions.focus"
      :placeholder="appliedOptions.placeholder ?? dateTimeFormat"
      :required="control.required"
      :invalid="!!control.errors"
      v-model="pickerValue"
      v-model:visible="showMenu"
      showIcon
      fluid
      :icon="pickerIcon"
      :minDate="minDate"
      :maxDate="maxDate"
      :timeOnly="false"
      showTime
      :stepMinute="1"
      :stepSecond="useSeconds ? 1 : undefined"
      :showSeconds="useSeconds"
      :hourFormat="ampm ? '12' : '24'"
      :showButtonBar="showActions"
      :showOnFocus="false"
      :hideOnDateSelect="!showActions"
      append-to="self"
      @focus="handleFocus"
      @blur="handleBlur"
      @date-select="onPickerChange"
      @clear-click="onClearClick"
    >
      <template #footer v-if="showActions">
        <div class="jsonforms-primevue-picker-footer">
          <Button :label="cancelLabel" severity="secondary" @click="onCancel" />
          <Button :label="okLabel" @click="onOk" />
        </div>
      </template>
    </DatePicker>
  </control-wrapper>
</template>

<script lang="ts">
import { defineComponent, computed, ref } from 'vue';
import { type ControlElement, type JsonSchema } from '@jsonforms/core';
import {
  rendererProps,
  useJsonFormsControl,
  type RendererProps,
} from '@jsonforms/vue';
import DatePicker from 'primevue/datepicker';
import Button from 'primevue/button';
import ControlWrapper from './ControlWrapper.vue';
import { DisabledIconFocus } from './directives';
import {
  parseDateTime,
  determineClearValue,
  expandLocaleFormat,
  usePrimeVueControl,
  useTranslator,
} from '../util';

const JSON_SCHEMA_DATE_TIME_FORMATS = [
  'YYYY-MM-DDTHH:mm:ss.SSSZ',
  'YYYY-MM-DDTHH:mm:ss.SSS',
  'YYYY-MM-DDTHH:mm:ssZ',
  'YYYY-MM-DDTHH:mm:ss',
];

type AjvMinMaxFormat = {
  formatMinimum?: string | { $data: any };
  formatExclusiveMinimum?: string | { $data: any };
  formatMaximum?: string | { $data: any };
  formatExclusiveMaximum?: string | { $data: any };
};

const controlRenderer = defineComponent({
  name: 'DateTimeControlRenderer',
  components: { ControlWrapper, DatePicker, Button },
  directives: { DisabledIconFocus },
  props: rendererProps<ControlElement>(),
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const t = useTranslator();
    const showMenu = ref(false);
    const tempValue = ref<Date | undefined>(undefined);

    const adaptValue = (v: any) => v || clearValue;
    const control = usePrimeVueControl(useJsonFormsControl(props), adaptValue);

    const dateTimeFormat = computed(() =>
      typeof control.appliedOptions.value.dateTimeFormat === 'string'
        ? (expandLocaleFormat(control.appliedOptions.value.dateTimeFormat) ??
          control.appliedOptions.value.dateTimeFormat)
        : (expandLocaleFormat('L LT') ?? 'YYYY-MM-DD H:mm'),
    );

    const dateTimeSaveFormat = computed(() =>
      typeof control.appliedOptions.value.dateTimeSaveFormat === 'string'
        ? control.appliedOptions.value.dateTimeSaveFormat
        : 'YYYY-MM-DDTHH:mm:ssZ',
    );

    const formats = computed(() => [
      dateTimeSaveFormat.value,
      dateTimeFormat.value,
      ...JSON_SCHEMA_DATE_TIME_FORMATS,
    ]);

    const useSeconds = computed(() => dateTimeFormat.value.includes('s'));

    const ampm = computed(() => control.appliedOptions.value.ampm === true);

    const pickerIcon = computed(() =>
      typeof control.appliedOptions.value.pickerIcon === 'string'
        ? control.appliedOptions.value.pickerIcon
        : 'pi pi-calendar-clock',
    );

    const minDate = computed(() => {
      const schema = control.control.value.schema as JsonSchema &
        AjvMinMaxFormat;
      if (typeof schema.formatMinimum === 'string')
        return parseDateTime(schema.formatMinimum, formats.value)?.toDate();
      if (typeof schema.formatExclusiveMinimum === 'string')
        return parseDateTime(schema.formatExclusiveMinimum, formats.value)
          ?.add(1, 'second')
          .toDate();
      return undefined;
    });

    const maxDate = computed(() => {
      const schema = control.control.value.schema as JsonSchema &
        AjvMinMaxFormat;
      if (typeof schema.formatMaximum === 'string')
        return parseDateTime(schema.formatMaximum, formats.value)?.toDate();
      if (typeof schema.formatExclusiveMaximum === 'string')
        return parseDateTime(schema.formatExclusiveMaximum, formats.value)
          ?.subtract(1, 'second')
          .toDate();
      return undefined;
    });

    const pickerValue = computed<Date | undefined>({
      get: () => {
        const val = control.control.value.data;
        const datetime = parseDateTime(val, formats.value);
        return datetime ? datetime.toDate() : undefined;
      },
      set: (val: Date | undefined) => {
        if (!val) {
          control.onChange(null);
          return;
        }

        const datetime = parseDateTime(val, formats.value);
        const newVal = datetime
          ? datetime.format(dateTimeSaveFormat.value)
          : null;
        if (newVal !== control.control.value.data) control.onChange(newVal);
      },
    });

    const showActions = computed(
      () => control.appliedOptions.value.showActions === true,
    );
    const cancelLabel = computed(() =>
      t.value(
        typeof control.appliedOptions.value.cancelLabel === 'string'
          ? control.appliedOptions.value.cancelLabel
          : 'Cancel',
      ),
    );

    const okLabel = computed(() =>
      t.value(
        typeof control.appliedOptions.value.okLabel === 'string'
          ? control.appliedOptions.value.okLabel
          : 'OK',
      ),
    );

    function onPickerChange(value: Date) {
      if (showActions.value && showMenu.value) {
        tempValue.value = value;
        return;
      }
      const datetime = parseDateTime(value, formats.value);
      const newVal = datetime
        ? datetime.format(dateTimeSaveFormat.value)
        : null;
      if (newVal !== control.control.value.data) control.onChange(newVal);
    }

    const onClearClick = () => {
      if (showActions.value && showMenu.value) {
        tempValue.value = undefined;
      } else {
        control.onChange(null);
      }
    };

    const onCancel = () => {
      tempValue.value = undefined;
      showMenu.value = false;
    };

    const onOk = () => {
      if (tempValue.value) {
        const datetime = parseDateTime(tempValue.value, formats.value);
        const newVal = datetime
          ? datetime.format(dateTimeSaveFormat.value)
          : null;
        if (newVal !== control.control.value.data) control.onChange(newVal);
      }
      tempValue.value = undefined;
      showMenu.value = false;
    };

    return {
      ...control,
      pickerValue,
      pickerIcon,
      dateTimeFormat,
      dateTimeSaveFormat,
      formats,
      useSeconds,
      ampm,
      minDate,
      maxDate,
      showActions,
      cancelLabel,
      okLabel,
      onPickerChange,
      onClearClick,
      onCancel,
      onOk,
      showMenu,
      tempValue,
    };
  },
});

export default controlRenderer;
</script>

<style scoped>
.jsonforms-primevue-picker-footer {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
  padding: 0.75rem;
}
</style>
