import { useTranslator } from '@jsonforms/vue';
import { useIcons } from '@jsonforms/vue-vuetify';
import { computed, defineComponent, h, inject, provide, type InjectionKey, type Ref } from 'vue';
import { VBtn, VMenu } from 'vuetify/components';
import { useVuetifyControlFeedback } from '../util/controlFeedback';

type IconValue = InstanceType<typeof VBtn>['$props']['icon'];
type MenuActivator = InstanceType<typeof VMenu>['$props']['activator'];

const pickerKey = Symbol() as InjectionKey<Ref<{ icon: IconValue; label: string }>>;
type ControlFeedbackBinding = Parameters<typeof useVuetifyControlFeedback>[0];
type Feedback<T extends ControlFeedbackBinding> = ReturnType<
  typeof useVuetifyControlFeedback<T['control']['value']>
>;

const pickerLabels = {
  date: { key: 'date.choose', fallback: 'Choose date' },
  time: { key: 'time.choose', fallback: 'Choose time' },
  'date-time': { key: 'dateTime.choose', fallback: 'Choose date and time' },
};

export function useTemporalPickerBinding<
  T extends ControlFeedbackBinding & {
    appliedOptions: Readonly<Ref<{ pickerIcon?: unknown }>>;
  },
>(native: T, kind: keyof typeof pickerLabels): Omit<T, keyof Feedback<T>> & Feedback<T> {
  const icons = kind === 'date' ? undefined : useIcons();
  const translate = useTranslator();
  const { key, fallback } = pickerLabels[kind];
  const defaultIcon = () => {
    if (!icons) return '$calendar';
    return kind === 'time' ? icons.current.value.clock : icons.current.value.calendarClock;
  };
  provide(
    pickerKey,
    computed(() => {
      const { pickerIcon } = native.appliedOptions.value;
      return {
        icon: typeof pickerIcon === 'string' ? pickerIcon : defaultIcon(),
        label: translate.value(key, fallback),
      };
    }),
  );
  return { ...native, ...useVuetifyControlFeedback(native) };
}

export const TemporalPickerMenu = defineComponent({
  inheritAttrs: false,
  props: { disabled: Boolean },
  setup(props, { attrs, slots }) {
    const picker = inject(pickerKey)!;
    return () =>
      h(
        VMenu,
        {
          ...attrs,
          disabled: props.disabled,
          // Date and time previously attached the activator to the input wrapper.
          activator: attrs.activator === 'parent' ? undefined : (attrs.activator as MenuActivator),
        },
        {
          ...slots,
          activator: ({ props: activatorProps }: { props: Record<string, unknown> }) =>
            h(VBtn, {
              ...activatorProps,
              icon: picker.value.icon,
              'aria-label': picker.value.label,
              disabled: props.disabled,
              type: 'button',
              size: 'small',
              variant: 'text',
            }),
        },
      );
  },
});
