import { useTranslator } from '@jsonforms/vue';
import dayjs from 'dayjs';
import {
  computed,
  defineComponent,
  h,
  inject,
  provide,
  useId,
  type Component,
  type InjectionKey,
  type Ref,
} from 'vue';
import { VAlert, VConfirmEdit } from 'vuetify/components';
import {
  useCalendarAvailability,
  type CalendarBounds,
  type CalendarDateRule,
} from '../util/allowedCalendarDates';
import { usePickerConfirmationDraft } from '../util/pickerConfirmationDraft';

type Confirmation = {
  staged: Readonly<Ref<boolean>>;
  allows: (date: string) => boolean;
};
type ConfirmScope = { model: Ref<Date | string | null>; actions: Component };
const confirmationKey: InjectionKey<Confirmation> = Symbol('date confirmation');

export function provideDateConfirmation(
  bounds: Readonly<Ref<CalendarBounds>>,
  staged: Readonly<Ref<boolean>>,
  getRule: () => CalendarDateRule | undefined,
) {
  const allows = useCalendarAvailability(bounds, getRule);
  provide(confirmationKey, { staged, allows });
  return allows;
}

export const DateConfirmEdit = defineComponent({
  inheritAttrs: false,
  props: { modelValue: [Date, String, null] },
  setup(props, { attrs, slots }) {
    const { staged, allows } = inject(confirmationKey)!;
    const { model } = usePickerConfirmationDraft(staged, () => {
      const date = props.modelValue;
      return date instanceof Date ? new Date(date) : (date ?? null);
    });
    const translate = useTranslator();
    const feedbackId = useId();
    const blocked = computed(() => {
      const date = model.value?.value;
      if (!staged.value || !date) return false;
      return !allows(dayjs(date).format('YYYY-MM-DD'));
    });

    return () =>
      h(
        VConfirmEdit,
        {
          ...attrs,
          modelValue: props.modelValue,
          hideActions: !staged.value,
          disabled: blocked.value ? ['save'] : undefined,
        },
        {
          default: (scope: ConfirmScope) => {
            model.value = scope.model;
            const actions = scope.actions;
            return slots.default?.({
              ...scope,
              describedBy: blocked.value ? feedbackId : undefined,
              actions: () => [
                blocked.value
                  ? h(VAlert, {
                      id: feedbackId,
                      text: translate.value(
                        'date.outOfRange',
                        'Select a date within the allowed range.',
                      ),
                      type: 'error',
                      density: 'compact',
                      variant: 'text',
                      role: 'status',
                    })
                  : null,
                h(actions),
              ],
            });
          },
        },
      );
  },
});
