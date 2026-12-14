import ClearableField from '../components/ClearableField.vue';
import {
  datePickerView,
  explicitClockViews,
  clockCalendarBounds,
  intersectDatePickerBounds,
  useClockPickerBounds,
  type ClockPickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { DateTimeControlRenderer, parseDateTime } from '@jsonforms/vue-vuetify';
import { useTranslator } from '@jsonforms/vue';
import {
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  provide,
  shallowRef,
  type Component,
  type InjectionKey,
  type Ref,
} from 'vue';
import { VConfirmEdit, VTab } from 'vuetify/components';
import ClockViewPicker from '../components/ClockViewPicker.vue';
import { clockViewsKey } from '../util/clockViews';
import { serializeDateTimePickerSelection, vuetifyClockWindow } from '../util/clockPicker';
import {
  temporalInputModel,
  temporalMaskDirective,
  useVuetifyTemporalInput,
} from '../util/temporalInput';
import CalendarViewPicker from '../components/CalendarViewPicker.vue';
import { calendarViewKey } from '../util/calendarView';

import {
  allowsDateTimeSelection,
  dateTimePickerDay,
  useDateTimePickerDraft,
  type DateTimeSelection,
} from '../util/dateTimePickerDraft';
import { clockCanFinishKey } from '../util/clockViews';

type Selection = DateTimeSelection;
type CalendarWindow = { min?: string; max?: string };
type DateTimeBinding = {
  clockBounds: ClockPickerBounds;
  pickerUsesSeconds: boolean;
  clockWindow: CalendarWindow;
  currentPickerSelection: Selection;
  showActions: boolean;
  setPickerSelection: (value: Selection) => void;
  savePickerSelection: (value: Selection) => void;
  calendarWindow: CalendarWindow;
};
type Confirmation = {
  bounds: Readonly<Ref<ClockPickerBounds>>;
  actions: Readonly<Ref<boolean>>;
  draft: Ref<Readonly<Ref<Selection>> | undefined>;
  immediateBlocked: Readonly<Ref<boolean>>;
};

const confirmationKey: InjectionKey<Confirmation> = Symbol('date-time confirmation');

// Bind the native ConfirmEdit to the same draft the upstream calendar and
// clock are rendering, so a staged date change updates the eligible times.
const ConfirmDateTime = defineComponent({
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const { bounds, actions, draft, immediateBlocked } = inject(confirmationKey)!;
    const translate = useTranslator();
    const blocked = computed(() => {
      const selection = draft.value?.value;
      return actions.value && !!selection && !allowsDateTimeSelection(bounds.value, selection);
    });
    const message = computed(() =>
      translate.value('dateTime.outOfRange', 'Select a date and time within the allowed range.'),
    );
    return () =>
      h(
        VConfirmEdit,
        {
          ...attrs,
          disabled: blocked.value ? ['save'] : undefined,
        },
        {
          default: (scope: { model: Ref<Selection> }) => {
            draft.value = scope.model;
            return [
              slots.default?.(scope),
              blocked.value || immediateBlocked.value
                ? h('p', { class: 'px-4 pb-2 text-error', role: 'status' }, message.value)
                : null,
            ];
          },
        },
      );
  },
});

// The upstream renderer keys its mobile tabs but the window uses named values.
const DateTimeTab = defineComponent({
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const value = getCurrentInstance()?.vnode.key;
    return () => h(VTab, { ...attrs, value }, slots);
  },
});

const setup = DateTimeControlRenderer.setup!;
const renderer: Component = {
  ...DateTimeControlRenderer,
  directives: { ...DateTimeControlRenderer.directives, maska: temporalMaskDirective },
  components: {
    ...DateTimeControlRenderer.components,
    VTextField: ClearableField,
    VConfirmEdit: ConfirmDateTime,
    VTab: DateTimeTab,
    VTimePicker: ClockViewPicker,
    VDatePicker: CalendarViewPicker,
  },
  setup(...args: Parameters<typeof setup>) {
    const binding = setup(...args) as Extract<ReturnType<typeof setup>, { control: unknown }>;
    const calendarView = computed(() =>
      datePickerView(binding.appliedOptions.value.views, binding.dateTimeFormat.value),
    );
    provide(calendarViewKey, calendarView);
    const clockViews = computed(() => explicitClockViews(binding.appliedOptions.value.views));
    const pickerUsesSeconds = computed(
      () => !!clockViews.value || binding.dateTimeFormat.value.includes('s'),
    );
    provide(clockViewsKey, clockViews);
    const clockBounds = useClockPickerBounds(
      binding.control,
      binding.appliedOptions,
      'date-time',
      pickerUsesSeconds,
    );
    const draft = shallowRef<Readonly<Ref<Selection>>>();
    const actions = computed(() => binding.appliedOptions.value.showActions === true);
    const temporal = useVuetifyTemporalInput(
      binding,
      'date-time',
      () => binding.dateTimeFormat.value,
    );
    const clockFormat = computed(() => (pickerUsesSeconds.value ? 'HH:mm:ss' : 'HH:mm'));
    const saveFormat = computed(() =>
      typeof binding.appliedOptions.value.dateTimeSaveFormat === 'string'
        ? binding.appliedOptions.value.dateTimeSaveFormat
        : 'YYYY-MM-DDTHH:mm:ssZ',
    );
    const parsed = computed(() =>
      parseDateTime(binding.control.value.data, [
        saveFormat.value,
        binding.dateTimeFormat.value,
        'YYYY-MM-DDTHH:mm:ss.SSSZ',
        'YYYY-MM-DDTHH:mm:ss.SSS',
        'YYYY-MM-DDTHH:mm:ssZ',
        'YYYY-MM-DDTHH:mm:ss',
      ]),
    );
    const committed = computed<Selection>(() => ({
      date: parsed.value?.toDate() ?? null,
      time: parsed.value?.format(clockFormat.value) ?? null,
    }));
    const editable = computed(
      () => binding.control.value.enabled && !binding.control.value.readonly,
    );
    function savePickerSelection(selection: Selection) {
      if (!editable.value || !allowsDateTimeSelection(clockBounds.value, selection)) return;
      const precision =
        calendarView.value !== 'day' && !pickerUsesSeconds.value ? parsed.value : null;
      const serialized = serializeDateTimePickerSelection(
        selection,
        clockFormat.value,
        saveFormat.value,
        precision,
      );
      if (serialized && serialized !== binding.control.value.data) {
        temporal.discardTemporalDraft();
        binding.onChange(serialized);
      }
    }
    const immediate = useDateTimePickerDraft({
      committed,
      bounds: clockBounds,
      active: computed(() => binding.showMenu.value && !actions.value && editable.value),
      path: () => binding.control.value.path,
      commit: savePickerSelection,
      onDateChange: () => {
        if (binding.mobile.value) binding.activeTab.value = 'time';
      },
    });
    const currentPickerSelection = computed(() =>
      actions.value ? committed.value : immediate.draft.value,
    );
    provide(clockCanFinishKey, immediate.eligible);
    provide(confirmationKey, {
      bounds: clockBounds,
      actions,
      draft,
      immediateBlocked: immediate.blocked,
    });
    return {
      ...binding,
      ...temporal,
      currentPickerSelection,
      savePickerSelection,
      setPickerSelection: (selection: Selection) => {
        immediate.draft.value = selection;
      },
      clockBounds,
      calendarView,
      pickerUsesSeconds,
      calendarWindow: computed(() =>
        intersectDatePickerBounds(
          clockCalendarBounds(clockBounds.value),
          binding.vuetifyProps('v-date-picker'),
        ),
      ),
      clockWindow: computed(() => {
        const selection = actions.value ? draft.value?.value : immediate.draft.value;
        return vuetifyClockWindow(
          clockBounds.value,
          binding.vuetifyProps('v-time-picker'),
          dateTimePickerDay(selection?.date),
        );
      }),
    };
  },
  computed: {
    ...DateTimeControlRenderer.computed,
    pickerValue: {
      get(this: DateTimeBinding) {
        return this.currentPickerSelection;
      },
      set(this: DateTimeBinding, selection: Selection) {
        if (this.showActions) this.savePickerSelection(selection);
        else this.setPickerSelection(selection);
      },
    },
    inputModel: temporalInputModel,
    useSeconds(this: { pickerUsesSeconds: boolean }) {
      return this.pickerUsesSeconds;
    },
    minDate(this: DateTimeBinding) {
      return this.calendarWindow.min;
    },
    maxDate(this: DateTimeBinding) {
      return this.calendarWindow.max;
    },
    minTime(this: DateTimeBinding) {
      return this.clockWindow.min;
    },
    maxTime(this: DateTimeBinding) {
      return this.clockWindow.max;
    },
  },
} as Component;

export default renderer;
