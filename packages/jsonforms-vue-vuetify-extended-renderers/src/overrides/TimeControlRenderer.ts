import ClearableField from '../components/ClearableField.vue';
import {
  explicitClockViews,
  isClockSelectionAllowed,
  useClockPickerBounds,
  type ClockPickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { TimeControlRenderer } from '@jsonforms/vue-vuetify';
import { computed, provide, type Component } from 'vue';
import ClockViewPicker from '../components/ClockViewPicker.vue';
import { clockViewsKey } from '../util/clockViews';
import { vuetifyClockWindow } from '../util/clockPicker';
import {
  temporalInputModel,
  temporalMaskDirective,
  useVuetifyTemporalInput,
  type TemporalInputBinding,
} from '../util/temporalInput';

type TimePickerBinding = {
  clockBounds: ClockPickerBounds;
  pickerUsesSeconds: boolean;
  clockWindow: { min?: string; max?: string };
};

const setup = TimeControlRenderer.setup!;
const onPickerChange = TimeControlRenderer.methods?.onPickerChange;
// Reuse the upstream mask, picker, and confirmation UI.
const renderer: Component = {
  ...TimeControlRenderer,
  directives: { ...TimeControlRenderer.directives, maska: temporalMaskDirective },
  components: {
    ...TimeControlRenderer.components,
    VTextField: ClearableField,
    VTimePicker: ClockViewPicker,
  },
  setup(...args: Parameters<typeof setup>) {
    const binding = setup(...args) as Extract<ReturnType<typeof setup>, { control: unknown }>;
    const clockViews = computed(() => explicitClockViews(binding.appliedOptions.value.views));
    const pickerUsesSeconds = computed(
      () => !!clockViews.value || binding.timeFormat.value.includes('s'),
    );
    provide(clockViewsKey, clockViews);
    const clockBounds = useClockPickerBounds(
      binding.control,
      binding.appliedOptions,
      'time',
      pickerUsesSeconds,
    );
    return {
      ...binding,
      ...useVuetifyTemporalInput(binding, 'time', () => binding.timeFormat.value),
      clockBounds,
      pickerUsesSeconds,
      clockWindow: computed(() =>
        vuetifyClockWindow(clockBounds.value, binding.vuetifyProps('v-time-picker')),
      ),
    };
  },
  computed: {
    ...TimeControlRenderer.computed,
    inputModel: temporalInputModel,
    useSeconds(this: { pickerUsesSeconds: boolean }) {
      return this.pickerUsesSeconds;
    },
    minTime(this: TimePickerBinding) {
      return this.clockWindow.min;
    },
    maxTime(this: TimePickerBinding) {
      return this.clockWindow.max;
    },
  },
  methods: {
    ...TimeControlRenderer.methods,
    onPickerChange(this: TimePickerBinding & TemporalInputBinding, value: string | null) {
      if (value && !isClockSelectionAllowed(this.clockBounds, value)) return;
      this.discardTemporalDraft();
      onPickerChange?.call(this, value);
    },
  },
} as Component;

export default renderer;
