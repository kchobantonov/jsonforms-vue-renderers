import { useControlErrorFiltering } from '@chobantonov/jsonforms-vue-renderer-common';
import {
  useVuetifyArrayControl as useNativeArrayControl,
  useVuetifyControl as useNativeControl,
} from '@jsonforms/vue-vuetify';
import { computed, type Ref } from 'vue';

type ControlFeedback = Parameters<typeof useControlErrorFiltering>[0]['value'] & {
  id: string;
  description: string;
  label: string;
  visible: boolean;
  required: boolean;
};

export function useVuetifyControlFeedback<T extends ControlFeedback>({
  control: source,
  touched,
  rawErrors,
}: {
  control: Readonly<Ref<T>>;
  touched: Ref<boolean>;
  rawErrors: Readonly<Ref<string>>;
}) {
  const unfiltered = computed(() => ({ ...source.value, errors: rawErrors.value }));
  const errors = useControlErrorFiltering(unfiltered, touched);
  const control = computed(() => ({ ...source.value, errors: errors.value }));
  const controlWrapper = computed(() => {
    const { id, description, errors, label, visible, required } = control.value;
    return { id, description, errors, label, visible, required };
  });
  return { control, controlWrapper };
}

export const useVuetifyControl: typeof useNativeControl = (input, adaptValue, debounceWait) => {
  const binding = useNativeControl(input, adaptValue, debounceWait);
  return { ...binding, ...useVuetifyControlFeedback(binding) };
};

export function useVuetifyFieldPresentation(
  compact: Readonly<Ref<boolean>>,
  binding?: ReturnType<typeof useVuetifyControl>,
) {
  return computed(() => {
    if (compact.value) {
      return { density: 'compact' as const, hideDetails: true, persistentHint: false };
    }
    return {
      label: binding?.computedLabel.value,
      hint: binding?.controlWrapper.value.description,
      persistentHint: binding?.persistentHint(),
    };
  });
}

export const useVuetifyArrayControl: typeof useNativeArrayControl = (input) => {
  const binding = useNativeArrayControl(input);
  const control = computed(() => ({
    ...binding.control.value,
    childErrors: input.control.value.childErrors,
  }));
  return { ...binding, control };
};
