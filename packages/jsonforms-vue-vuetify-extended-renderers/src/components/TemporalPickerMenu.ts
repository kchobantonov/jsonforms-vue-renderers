import { useTranslator } from '@jsonforms/vue';
import { computed, defineComponent, h, inject, provide, type InjectionKey, type Ref } from 'vue';
import { VBtn, VMenu } from 'vuetify/components';

type IconValue = InstanceType<typeof VBtn>['$props']['icon'];
type MenuActivator = InstanceType<typeof VMenu>['$props']['activator'];

const pickerKey = Symbol() as InjectionKey<Ref<{ icon: IconValue; label: string }>>;

export function provideTemporalPicker(icon: () => IconValue, key: string, fallback: string) {
  const translate = useTranslator();
  provide(
    pickerKey,
    computed(() => ({ icon: icon(), label: translate.value(key, fallback) })),
  );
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
