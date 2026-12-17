import ClearableField from '../components/ClearableField.vue';
import { useTemporalPickerBinding, TemporalPickerMenu } from '../components/TemporalPickerMenu';
import {
  readClockPickerValue,
  formatClockPickerValue,
  temporalFormatProfiles,
  useClockPickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { parseDateTime, TimeControlRenderer } from '@jsonforms/vue-vuetify';
import { computed, provide, type Component } from 'vue';
import ClockViewPicker from '../components/ClockViewPicker.vue';
import { provideTimeConfirmation, TimeConfirmEdit } from '../components/TimeConfirmEdit';
import { clockViewsKey, useClockPickerViews } from '../util/clockViews';
import { parseAllowedClockSelection, vuetifyClockWindow } from '../util/clockPicker';
import {
  temporalInputModel,
  temporalMaskDirective,
  useVuetifyTemporalInput,
  type TemporalInputBinding,
} from '../util/temporalInput';

type TimePickerBinding = {
  allowsTime: (value: string) => boolean;
  pickerUsesSeconds: boolean;
  clockMillisecond: number;
  pickerOffset?: string;
  clockValue: string | null;
  onPickerChange: (value: string | null) => void;
  clockWindow: { min?: string; max?: string };
  onChange: (value: string) => void;
  timeSaveFormat: string;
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
    const binding = useTemporalPickerBinding(native, 'time');
    const { clockViews, useSeconds: pickerUsesSeconds } = useClockPickerViews(
      binding.appliedOptions,
      binding.timeFormat,
    );
    provide(clockViewsKey, clockViews);
    const clockBounds = useClockPickerBounds(
      binding.control,
      binding.appliedOptions,
      'time',
      pickerUsesSeconds,
      undefined,
      binding.timeFormat,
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
      clockMillisecond: computed(() => clockBounds.value.millisecond ?? 0),
      pickerOffset: computed(() => clockBounds.value.offset),
      clockValue: computed(() => {
        const profile = temporalFormatProfiles.time;
        const configured = binding.appliedOptions.value.timeSaveFormat;
        const save = typeof configured === 'string' ? configured : profile.defaultSave;
        const data = binding.control.value.data;
        const wall = readClockPickerValue(data, save, clockBounds.value.offset, () =>
          parseDateTime(data, [save, binding.timeFormat.value, ...profile.formats]),
        );
        return wall?.format(pickerUsesSeconds.value ? 'HH:mm:ss' : 'HH:mm') ?? null;
      }),
      clockWindow: computed(() =>
        vuetifyClockWindow(clockBounds.value, binding.vuetifyProps('v-time-picker')),
      ),
    };
  },
  computed: {
    ...TimeControlRenderer.computed,
    inputModel: temporalInputModel,
    pickerValue: {
      get(this: TimePickerBinding) {
        return this.clockValue;
      },
      set(this: TimePickerBinding, value: string | null) {
        this.onPickerChange(value);
      },
    },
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
      if (!value) {
        this.discardTemporalDraft();
        onPickerChange?.call(this, value);
        return;
      }
      const format = this.pickerUsesSeconds ? 'HH:mm:ss' : 'HH:mm';
      const selection = parseAllowedClockSelection(
        value,
        format,
        this.allowsTime,
        this.clockMillisecond,
        this.pickerOffset,
      );
      if (!selection) return;
      this.discardTemporalDraft();
      this.onChange(formatClockPickerValue(selection, this.timeSaveFormat, this.pickerOffset));
    },
  },
} as Component;

export default renderer;
