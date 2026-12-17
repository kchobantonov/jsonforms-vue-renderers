import {
  usePendingEdits,
  type ClockPickerBounds,
} from '@chobantonov/jsonforms-vue-renderer-common';
import { useTranslator } from '@jsonforms/vue';
import {
  computed,
  defineComponent,
  h,
  inject,
  provide,
  type Component,
  type InjectionKey,
  type Ref,
} from 'vue';
import { VAlert, VConfirmEdit } from 'vuetify/components';
import { clockDraftKey, provideClockDraftPending } from '../util/clockViews';
import { allowsVuetifyClockSelection, type VuetifyClockOptions } from '../util/clockPicker';
import { usePickerConfirmationDraft } from '../util/pickerConfirmationDraft';

type AllowsTime = (value: string) => boolean;
type TimeDraft = Ref<string | null | undefined>;
type ConfirmScope = { model: TimeDraft; actions: Component };
const timeConfirmationKey: InjectionKey<AllowsTime> = Symbol('time confirmation');

export function provideTimeConfirmation(
  staged: Readonly<Ref<boolean>>,
  bounds: Readonly<Ref<ClockPickerBounds>>,
  getNativeClock: () => VuetifyClockOptions,
) {
  const pending = provideClockDraftPending(staged);
  const allows = (value: string) =>
    allowsVuetifyClockSelection(bounds.value, getNativeClock(), value);
  provide(timeConfirmationKey, allows);
  return { pending, allows };
}

export const TimeConfirmEdit = defineComponent({
  inheritAttrs: false,
  props: { modelValue: [String, null] },
  setup(props, { attrs, slots }) {
    const { pending, staged } = inject(clockDraftKey)!;
    const allows = inject(timeConfirmationKey)!;
    const { model, reset } = usePickerConfirmationDraft(staged, () => props.modelValue);
    const translate = useTranslator();
    const blocked = computed(() => {
      const time = model.value?.value;
      return staged.value && !!time && time !== props.modelValue && !allows(time);
    });
    usePendingEdits().register({
      cancel: reset,
      isBlocked: () => blocked.value,
    });

    return () =>
      h(
        VConfirmEdit,
        {
          ...attrs,
          modelValue: props.modelValue,
          disabled: pending.value || blocked.value ? ['save'] : undefined,
        },
        {
          default: (scope: ConfirmScope) => {
            model.value = scope.model;
            const actions = scope.actions;
            return slots.default?.({
              ...scope,
              actions: () => [
                blocked.value && !pending.value
                  ? h(VAlert, {
                      text: translate.value(
                        'time.outOfRange',
                        'Select a time within the allowed range.',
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
