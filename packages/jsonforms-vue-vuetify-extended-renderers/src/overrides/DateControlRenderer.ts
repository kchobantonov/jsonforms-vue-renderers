import ClearableField from '../components/ClearableField.vue';
import {
  datePickerView,
  intersectDatePickerBounds,
  isPickerDateAllowed,
  useDatePickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { DateControlRenderer } from '@jsonforms/vue-vuetify';
import dayjs from 'dayjs';
import { computed, provide, type Component } from 'vue';

import {
  temporalInputModel,
  temporalMaskDirective,
  useVuetifyTemporalInput,
  type TemporalInputBinding,
} from '../util/temporalInput';
import CalendarViewPicker from '../components/CalendarViewPicker.vue';
import { calendarViewKey } from '../util/calendarView';

type DatePickerBinding = { dateBounds: { min?: string; max?: string } };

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
    VDatePicker: CalendarViewPicker,
  },
  setup(...args: Parameters<typeof setup>) {
    const binding = setup(...args) as Extract<ReturnType<typeof setup>, { control: unknown }>;
    const calendarView = computed(() =>
      datePickerView(binding.appliedOptions.value.views, binding.dateFormat.value),
    );
    provide(calendarViewKey, calendarView);
    const dateBounds = useDatePickerBounds(binding.control, binding.appliedOptions);
    return {
      ...binding,
      dateBounds: computed(() =>
        intersectDatePickerBounds(dateBounds.value, binding.vuetifyProps('v-date-picker')),
      ),
      ...useVuetifyTemporalInput(binding, 'date', () => binding.dateFormat.value),
    };
  },
  computed: {
    ...DateControlRenderer.computed,
    inputModel: temporalInputModel,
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
      if (value && !isPickerDateAllowed(dayjs(value).format('YYYY-MM-DD'), this.dateBounds)) return;
      this.discardTemporalDraft();
      onPickerChange?.call(this, value);
    },
  },
} as Component;

export default renderer;
