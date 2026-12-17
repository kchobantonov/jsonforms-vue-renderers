import ClearableField from '../components/ClearableField.vue';
import { useTemporalPickerBinding, TemporalPickerMenu } from '../components/TemporalPickerMenu';
import {
  datePickerView,
  clockCalendarBounds,
  readClockPickerValue,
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
import {
  clockCanFinishKey,
  clockDraftKey,
  clockViewsKey,
  provideClockDraftPending,
  useClockPickerViews,
} from '../util/clockViews';
import { vuetifyClockWindow } from '../util/clockPicker';
import {
  temporalInputModel,
  temporalMaskDirective,
  useVuetifyTemporalInput,
} from '../util/temporalInput';
import CalendarViewPicker from '../components/CalendarViewPicker.vue';
import { calendarViewKey } from '../util/calendarView';
import { useCalendarAvailability } from '../util/allowedCalendarDates';

import {
  createDateTimePickerCommit,
  dateTimePickerDay,
  dateTimePickerValue,
  dateTimeSelectionGuard,
  useDateTimePickerDraft,
  type DateTimeSelection,
} from '../util/dateTimePickerDraft';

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
  allows: (selection: Selection) => boolean;
  actions: Readonly<Ref<boolean>>;
  draft: Ref<Readonly<Ref<Selection>> | undefined>;
  immediateRangeFeedback: Readonly<Ref<boolean>>;
};

const confirmationKey: InjectionKey<Confirmation> = Symbol('date-time confirmation');

// Bind the native ConfirmEdit to the same draft the upstream calendar and
// clock are rendering, so a staged date change updates the eligible times.
const ConfirmDateTime = defineComponent({
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const { allows, actions, draft, immediateRangeFeedback } = inject(confirmationKey)!;
    const { pending: clockDraftPending } = inject(clockDraftKey)!;
    const translate = useTranslator();
    const blocked = computed(() => {
      const selection = draft.value?.value;
      return actions.value && !!selection && !allows(selection);
    });
    const message = computed(() =>
      translate.value('dateTime.outOfRange', 'Select a date and time within the allowed range.'),
    );
    return () =>
      h(
        VConfirmEdit,
        {
          ...attrs,
          disabled: blocked.value || clockDraftPending.value ? ['save'] : undefined,
        },
        {
          default: (scope: { model: Ref<Selection> }) => {
            draft.value = scope.model;
            return [
              slots.default?.(scope),
              blocked.value || immediateRangeFeedback.value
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
    const translate = useTranslator();
    const label = computed(() =>
      value === 'date'
        ? translate.value('dateTime.dateTab', 'Date')
        : translate.value('dateTime.timeTab', 'Time'),
    );
    return () => h(VTab, { 'aria-label': label.value, ...attrs, value }, slots);
  },
});

const setup = DateTimeControlRenderer.setup!;
const renderer: Component = {
  ...DateTimeControlRenderer,
  directives: { ...DateTimeControlRenderer.directives, maska: temporalMaskDirective },
  components: {
    ...DateTimeControlRenderer.components,
    VTextField: ClearableField,
    VMenu: TemporalPickerMenu,
    VConfirmEdit: ConfirmDateTime,
    VTab: DateTimeTab,
    // Vuetify moves tab focus between sibling elements.
    VSpacer: () => null,
    VTimePicker: ClockViewPicker,
    VDatePicker: CalendarViewPicker,
  },
  setup(...args: Parameters<typeof setup>) {
    const native = setup(...args) as Extract<ReturnType<typeof setup>, { control: unknown }>;
    const binding = useTemporalPickerBinding(native, 'date-time');
    const calendarView = computed(() =>
      datePickerView(binding.appliedOptions.value.views, binding.dateTimeFormat.value),
    );
    provide(calendarViewKey, calendarView);
    const { clockViews, useSeconds: pickerUsesSeconds } = useClockPickerViews(
      binding.appliedOptions,
      binding.dateTimeFormat,
    );
    provide(clockViewsKey, clockViews);
    const saveFormat = computed(() =>
      typeof binding.appliedOptions.value.dateTimeSaveFormat === 'string'
        ? binding.appliedOptions.value.dateTimeSaveFormat
        : 'YYYY-MM-DDTHH:mm:ssZ',
    );
    const clockBounds = useClockPickerBounds(
      binding.control,
      binding.appliedOptions,
      'date-time',
      pickerUsesSeconds,
      saveFormat,
      binding.dateTimeFormat,
    );
    const calendarWindow = computed(() =>
      intersectDatePickerBounds(
        clockCalendarBounds(clockBounds.value),
        binding.vuetifyProps('v-date-picker'),
      ),
    );
    const allowsDate = useCalendarAvailability(
      calendarWindow,
      () => binding.vuetifyProps('v-date-picker').allowedDates,
    );
    const draft = shallowRef<Readonly<Ref<Selection>>>();
    const actions = computed(() => binding.appliedOptions.value.showActions === true);
    provideClockDraftPending(actions);
    const temporal = useVuetifyTemporalInput(
      binding,
      'date-time',
      () => binding.dateTimeFormat.value,
    );
    const clockFormat = computed(() => (pickerUsesSeconds.value ? 'HH:mm:ss' : 'HH:mm'));
    const data = computed(() => binding.control.value.data);
    const parsed = computed(() =>
      parseDateTime(data.value, [
        saveFormat.value,
        binding.dateTimeFormat.value,
        'YYYY-MM-DDTHH:mm:ss.SSSZ',
        'YYYY-MM-DDTHH:mm:ss.SSS',
        'YYYY-MM-DDTHH:mm:ssZ',
        'YYYY-MM-DDTHH:mm:ss',
      ]),
    );
    const allowsSelection = dateTimeSelectionGuard(
      clockBounds,
      allowsDate,
      () => binding.vuetifyProps('v-time-picker'),
      () => parsed.value,
    );
    const pickerOffset = computed(() => clockBounds.value.offset);
    const wall = computed(() =>
      readClockPickerValue(data.value, saveFormat.value, pickerOffset.value, () => parsed.value),
    );
    const committed = computed(() =>
      dateTimePickerValue(wall.value, clockFormat.value, pickerOffset.value),
    );
    const editable = computed(
      () => binding.control.value.enabled && !binding.control.value.readonly,
    );
    const canSaveSelection = (selection: Selection) => editable.value && allowsSelection(selection);
    const savePickerSelection = createDateTimePickerCommit({
      allows: canSaveSelection,
      clockFormat,
      bounds: clockBounds,
      saveFormat,
      current: wall,
      retainPrecision: () => calendarView.value !== 'day' && !pickerUsesSeconds.value,
      value: () => data.value,
      discard: temporal.discardTemporalDraft,
      onChange: binding.onChange,
    });
    const immediate = useDateTimePickerDraft({
      committed,
      allows: allowsSelection,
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
      allows: canSaveSelection,
      actions,
      draft,
      immediateRangeFeedback: immediate.showRangeFeedback,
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
      calendarWindow,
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
