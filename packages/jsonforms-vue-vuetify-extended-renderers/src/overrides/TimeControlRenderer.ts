import { useVuetifyControlFeedback } from '../util/controlFeedback';
import ClearableField from '../components/ClearableField.vue';
import { provideTemporalPicker, TemporalPickerMenu } from '../components/TemporalPickerMenu';
import {
  explicitClockViews,
  useClockPickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { TimeControlRenderer, useIcons } from '@jsonforms/vue-vuetify';
import { computed, provide, type Component } from 'vue';
import ClockViewPicker from '../components/ClockViewPicker.vue';
import { provideTimeConfirmation, TimeConfirmEdit } from '../components/TimeConfirmEdit';
import { clockViewsKey } from '../util/clockViews';
import { vuetifyClockWindow } from '../util/clockPicker';
import {
  temporalInputModel,
  temporalMaskDirective,
  useVuetifyTemporalInput,
  type TemporalInputBinding,
} from '../util/temporalInput';

type TimePickerBinding = {
  allowsTime: (value: string) => boolean;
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
    VMenu: TemporalPickerMenu,
    VTimePicker: ClockViewPicker,
    VConfirmEdit: TimeConfirmEdit,
  },
  setup(...args: Parameters<typeof setup>) {
    const native = setup(...args) as Extract<ReturnType<typeof setup>, { control: unknown }>;
    const binding = { ...native, ...useVuetifyControlFeedback(native) };
    const icons = useIcons();
    provideTemporalPicker(
      () => {
        const icon = binding.appliedOptions.value.pickerIcon;
        return typeof icon === 'string' ? icon : icons.current.value.clock;
      },
      'time.choose',
      'Choose time',
    );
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
    const { allows } = provideTimeConfirmation(
      computed(() => binding.appliedOptions.value.showActions === true),
      clockBounds,
      () => binding.vuetifyProps('v-time-picker'),
    );
    return {
      ...binding,
      ...useVuetifyTemporalInput(binding, 'time', () => binding.timeFormat.value),
      allowsTime: allows,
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
      if (value && !this.allowsTime(value)) return;
      this.discardTemporalDraft();
      onPickerChange?.call(this, value);
    },
  },
} as Component;

export default renderer;
