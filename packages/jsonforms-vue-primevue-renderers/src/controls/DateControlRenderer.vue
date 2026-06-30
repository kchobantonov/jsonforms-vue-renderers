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
      :placeholder="appliedOptions.placeholder ?? primeDateFormat"
      :required="control.required"
      :invalid="!!control.errors"
      v-model="pickerValue"
      v-model:visible="showMenu"
      showIcon
      fluid
      :icon="pickerIcon"
      :dateFormat="primeDateFormat"
      :minDate="minDate"
      :maxDate="maxDate"
      :view="viewMode"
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
import { defineComponent, ref, computed, watch } from 'vue';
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
  convertDayjsToPrimeDateFormat,
  usePrimeVueControl,
  useTranslator,
} from '../util';

type ViewModeType = 'date' | 'month' | 'year';

type AjvMinMaxFormat = {
  formatMinimum?: string | { $data: any };
  formatExclusiveMinimum?: string | { $data: any };
  formatMaximum?: string | { $data: any };
  formatExclusiveMaximum?: string | { $data: any };
};

const JSON_SCHEMA_DATE_FORMATS = ['YYYY-MM-DD'];

const controlRenderer = defineComponent({
  name: 'DateControlRenderer',
  components: { ControlWrapper, DatePicker, Button },
  directives: { DisabledIconFocus },
  props: { ...rendererProps<ControlElement>() },
  setup(props: RendererProps<ControlElement>) {
    const clearValue = determineClearValue('');
    const t = useTranslator();
    const showMenu = ref(false);
    const tempValue = ref<Date | undefined>(undefined);

    const adaptValue = (value: any) => value || clearValue;
    const control = usePrimeVueControl(useJsonFormsControl(props), adaptValue);

    const dateFormat = computed<string>(() =>
      typeof control.appliedOptions.value.dateFormat === 'string'
        ? (expandLocaleFormat(control.appliedOptions.value.dateFormat) ??
          control.appliedOptions.value.dateFormat)
        : (expandLocaleFormat('L') ?? 'mm/dd/yy'),
    );

    // PrimeVue's DatePicker expects jQuery-UI-style date tokens, not dayjs
    // tokens, so convert for display/placeholder (model save still uses dayjs).
    const primeDateFormat = computed<string>(() =>
      convertDayjsToPrimeDateFormat(dateFormat.value),
    );

    const viewMode = ref<ViewModeType>('date');

    const views = computed<('day' | 'month' | 'year')[] | undefined>(() =>
      Array.isArray(control.appliedOptions.value.views)
        ? control.appliedOptions.value.views.filter((v: string) =>
            ['day', 'month', 'year'].includes(v),
          )
        : undefined,
    );

    if (views.value) {
      const allowedViewModes = computed<ViewModeType[]>(() => {
        const viewPriority: Record<ViewModeType, number> = {
          date: 1,
          month: 2,
          year: 3,
        };
        return views
          .value!.map((v) =>
            v === 'day'
              ? 'date'
              : v === 'month'
                ? 'month'
                : v === 'year'
                  ? 'year'
                  : null,
          )
          .filter((v): v is ViewModeType => v !== null)
          .sort((a, b) => viewPriority[a] - viewPriority[b]);
      });

      if (allowedViewModes.value.length > 0)
        viewMode.value = allowedViewModes.value[0];

      watch(viewMode, (newMode) => {
        if (!allowedViewModes.value.includes(newMode)) {
          switch (newMode) {
            case 'date':
              viewMode.value = allowedViewModes.value.includes('month')
                ? 'month'
                : 'year';
              break;
            case 'month':
              viewMode.value = allowedViewModes.value.includes('year')
                ? 'year'
                : 'date';
              break;
            case 'year':
              viewMode.value = allowedViewModes.value.includes('month')
                ? 'month'
                : 'date';
              break;
          }
        }
      });
    }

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

        const date = parseDateTime(val, formats.value);
        const newVal = date ? date.format(dateSaveFormat.value) : null;
        if (newVal !== control.control.value.data) control.onChange(newVal);
      },
    });

    const minDate = computed<Date | undefined>(() => {
      const schema = control.control.value.schema as JsonSchema &
        AjvMinMaxFormat;
      let minStr: string | undefined;
      if (typeof schema.formatMinimum === 'string')
        minStr = schema.formatMinimum;
      else if (typeof schema.formatExclusiveMinimum === 'string') {
        let date = parseDateTime(schema.formatExclusiveMinimum, formats.value);
        if (date) {
          date = date.add(1, 'day');
          minStr = date.format('YYYY-MM-DD');
        } else minStr = schema.formatExclusiveMinimum;
      }
      return minStr
        ? parseDateTime(minStr, formats.value)?.toDate()
        : undefined;
    });

    const maxDate = computed<Date | undefined>(() => {
      const schema = control.control.value.schema as JsonSchema &
        AjvMinMaxFormat;
      let maxStr: string | undefined;
      if (typeof schema.formatMaximum === 'string')
        maxStr = schema.formatMaximum;
      else if (typeof schema.formatExclusiveMaximum === 'string') {
        let date = parseDateTime(schema.formatExclusiveMaximum, formats.value);
        if (date) {
          date = date.subtract(1, 'day');
          maxStr = date.format('YYYY-MM-DD');
        } else maxStr = schema.formatExclusiveMaximum;
      }
      return maxStr
        ? parseDateTime(maxStr, formats.value)?.toDate()
        : undefined;
    });

    const pickerIcon = computed(() =>
      typeof control.appliedOptions.value.pickerIcon === 'string'
        ? control.appliedOptions.value.pickerIcon
        : 'pi pi-calendar',
    );

    const dateSaveFormat = computed(() =>
      typeof control.appliedOptions.value.dateSaveFormat === 'string'
        ? control.appliedOptions.value.dateSaveFormat
        : 'YYYY-MM-DD',
    );

    const formats = computed(() => [
      dateSaveFormat.value,
      dateFormat.value,
      ...JSON_SCHEMA_DATE_FORMATS,
    ]);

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
      const date = parseDateTime(value, formats.value);
      const newVal = date ? date.format(dateSaveFormat.value) : null;
      if (newVal !== control.control.value.data) control.onChange(newVal);
    }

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
        const date = parseDateTime(tempValue.value, formats.value);
        const newVal = date ? date.format(dateSaveFormat.value) : null;
        if (newVal !== control.control.value.data) control.onChange(newVal);
      }
      tempValue.value = undefined;
      showMenu.value = false;
    }

    return {
      ...control,
      viewMode,
      views,
      pickerValue,
      minDate,
      maxDate,
      pickerIcon,
      dateFormat,
      primeDateFormat,
      dateSaveFormat,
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
