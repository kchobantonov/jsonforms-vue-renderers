import { useVuetifyControlFeedback } from '../util/controlFeedback';
import ClearableField from '../components/ClearableField.vue';
import { provideTemporalPicker, TemporalPickerMenu } from '../components/TemporalPickerMenu';
import {
  datePickerView,
  intersectDatePickerBounds,
  useDatePickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { DateControlRenderer, parseDateTime } from '@jsonforms/vue-vuetify';
import dayjs from 'dayjs';
import { computed, provide, type Component } from 'vue';

import {
  temporalInputModel,
  temporalMaskDirective,
  useVuetifyTemporalInput,
  type TemporalInputBinding,
} from '../util/temporalInput';
import CalendarViewPicker from '../components/CalendarViewPicker.vue';
import { DateConfirmEdit, provideDateConfirmation } from '../components/DateConfirmEdit';
import { calendarViewKey } from '../util/calendarView';

type DatePickerBinding = {
  dateBounds: { min?: string; max?: string };
  pickerData: unknown;
  allowsPickerDate: (date: string) => boolean;
  formats: string[];
  onPickerChange: (value: Date | null) => void;
};

// Keep the upstream calendar, mask and confirmation UI. Replace its literal
// bound calculation so it can intersect schema and framework limits.
const setup = DateControlRenderer.setup!;
const onPickerChange = DateControlRenderer.methods?.onPickerChange;
const renderer: Component = {
  ...DateControlRenderer,
  directives: { ...DateControlRenderer.directives, maska: temporalMaskDirective },
  components: {
    ...DateControlRenderer.components,
    VTextField: ClearableField,
    VMenu: TemporalPickerMenu,
    VDatePicker: CalendarViewPicker,
    VConfirmEdit: DateConfirmEdit,
  },
  setup(...args: Parameters<typeof setup>) {
    const native = setup(...args) as Extract<ReturnType<typeof setup>, { control: unknown }>;
    const binding = { ...native, ...useVuetifyControlFeedback(native) };
    provideTemporalPicker(
      () => {
        const icon = binding.appliedOptions.value.pickerIcon;
        return typeof icon === 'string' ? icon : '$calendar';
      },
      'date.choose',
      'Choose date',
    );
    const calendarView = computed(() =>
      datePickerView(binding.appliedOptions.value.views, binding.dateFormat.value),
    );
    provide(calendarViewKey, calendarView);
    const schemaBounds = useDatePickerBounds(binding.control, binding.appliedOptions);
    const dateBounds = computed(() =>
      intersectDatePickerBounds(schemaBounds.value, binding.vuetifyProps('v-date-picker')),
    );
    const allowsPickerDate = provideDateConfirmation(
      dateBounds,
      computed(() => binding.appliedOptions.value.showActions === true),
      () => binding.vuetifyProps('v-date-picker').allowedDates,
    );
    return {
      ...binding,
      dateBounds,
      allowsPickerDate,
      pickerData: computed(() => binding.control.value.data),
      ...useVuetifyTemporalInput(binding, 'date', () => binding.dateFormat.value),
    };
  },
  computed: {
    ...DateControlRenderer.computed,
    inputModel: temporalInputModel,
    pickerValue: {
      get(this: DatePickerBinding) {
        return parseDateTime(this.pickerData as string | undefined, this.formats)?.toDate() ?? null;
      },
      set(this: DatePickerBinding, value: Date | null) {
        this.onPickerChange(value);
      },
    },
    minDate(this: DatePickerBinding) {
      return this.dateBounds.min;
    },
    maxDate(this: DatePickerBinding) {
      return this.dateBounds.max;
    },
  },
  methods: {
    ...DateControlRenderer.methods,
    onPickerChange(this: DatePickerBinding & TemporalInputBinding, value: Date | null) {
      if (value && !this.allowsPickerDate(dayjs(value).format('YYYY-MM-DD'))) return;
      this.discardTemporalDraft();
      onPickerChange?.call(this, value);
    },
  },
} as Component;

export default renderer;
