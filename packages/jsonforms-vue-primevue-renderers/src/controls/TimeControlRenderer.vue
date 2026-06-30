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
      :placeholder="appliedOptions.placeholder ?? timeFormat"
      :required="control.required"
      :invalid="!!control.errors"
      v-model="pickerValue"
      v-model:visible="showMenu"
      showIcon
      fluid
      :icon="pickerIcon"
      :timeOnly="true"
      :stepMinute="1"
      :stepSecond="useSeconds ? 1 : undefined"
      :showSeconds="useSeconds"
      :hourFormat="ampm ? '12' : '24'"
      :minDate="minTimeDate"
      :maxDate="maxTimeDate"
      :showButtonBar="showActions"
      :showOnFocus="false"
      :hideOnDateSelect="!showActions"
      append-to="self"
      @focus="handleFocus"
      @blur="handleBlur"
      @dateSelect="onPickerChange"
      @clearClick="onClearClick"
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
import { type ControlElement, type JsonSchema } from '@jsonforms/core';
import { computed, defineComponent, ref } from 'vue';
import {
  rendererProps,
  useJsonFormsControl,
  type RendererProps,
} from '@jsonforms/vue';
import DatePicker from 'primevue/datepicker';
import Button from 'primevue/button';
import {
  useTranslator,
  parseDateTime,
  determineClearValue,
  usePrimeVueControl,
} from '../util';
import ControlWrapper from './ControlWrapper.vue';
import { DisabledIconFocus } from './directives';

const JSON_SCHEMA_TIME_FORMATS = [
  'HH:mm:ss.SSSZ',
  'HH:mm:ss.SSS',
  'HH:mm:ssZ',
  'HH:mm:ss',
];

type AjvMinMaxFormat = {
  formatMinimum?: string | { $data: any };
  formatExclusiveMinimum?: string | { $data: any };
  formatMaximum?: string | { $data: any };
  formatExclusiveMaximum?: string | { $data: any };
};

const controlRenderer = defineComponent({
  name: 'TimeControlRenderer',
  components: { ControlWrapper, DatePicker, Button },
  directives: { DisabledIconFocus },
  props: {
    ...rendererProps<ControlElement>(),
  },
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const t = useTranslator();
    const showMenu = ref(false);
    const tempValue = ref<Date | undefined>(undefined);

    const control = usePrimeVueControl(
      useJsonFormsControl(props),
      (v) => v || clearValue,
    );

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

    const ampm = computed(() => control.appliedOptions.value.ampm === true);
    const timeFormat = computed(() =>
      typeof control.appliedOptions.value.timeFormat === 'string'
        ? control.appliedOptions.value.timeFormat
        : 'HH:mm',
    );

    const useSeconds = computed(() => timeFormat.value.includes('s'));

    const timeSaveFormat = computed(() =>
      typeof control.appliedOptions.value.timeSaveFormat === 'string'
        ? control.appliedOptions.value.timeSaveFormat
        : 'HH:mm:ssZ',
    );

    const formats = computed(() => [
      timeSaveFormat.value,
      timeFormat.value,
      ...JSON_SCHEMA_TIME_FORMATS,
    ]);

    const pickerIcon = computed(
      () => control.appliedOptions.value.pickerIcon || 'pi pi-clock',
    );

    const pickerValue = computed<Date | undefined>({
      get: () => {
        const val = control.control.value.data;
        const date = parseDateTime(val, formats.value);
        return date ? date.toDate() : undefined;
      },
      set: (val: Date | undefined) => {
        if (!val) {
          control.onChange(null);
          return;
        }

        const time = parseDateTime(val, formats.value);
        const newVal = time ? time.format(timeSaveFormat.value) : null;
        if (newVal !== control.control.value.data) control.onChange(newVal);
      },
    });

    const minTimeDate = computed(() => {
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

    const maxTimeDate = computed(() => {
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

    const onPickerChange = (value: Date) => {
      if (showActions.value && showMenu.value) {
        tempValue.value = value;
        return;
      }

      const time = parseDateTime(value, formats.value);
      const newVal = time ? time.format(timeSaveFormat.value) : null;
      if (newVal !== control.control.value.data) control.onChange(newVal);
    };

    function onClearClick() {
      if (showActions.value && showMenu.value) {
        tempValue.value = undefined;
      } else {
        control.onChange(null);
      }
    }

    function onCancel() {
      tempValue.value = undefined;
      showMenu.value = false;
    }
    function onOk() {
      if (tempValue.value) {
        const time = parseDateTime(tempValue.value, formats.value);
        const newVal = time ? time.format(timeSaveFormat.value) : null;
        if (newVal !== control.control.value.data) control.onChange(newVal);
      }
      tempValue.value = undefined;
      showMenu.value = false;
    }

    return {
      ...control,
      pickerValue,
      pickerIcon,
      timeFormat,
      useSeconds,
      ampm,
      minTimeDate,
      maxTimeDate,
      showActions,
      cancelLabel,
      okLabel,
      onPickerChange,
      onClearClick,
      onCancel,
      onOk,
      showMenu,
      tempValue,
      t,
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
