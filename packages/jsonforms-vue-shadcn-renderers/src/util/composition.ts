import {
  isDescriptionHidden,
  type ControlElement,
  type DispatchPropsOfControl,
  type DispatchPropsOfMultiEnumControl,
  type UISchemaElement,
} from '@jsonforms/core';
import debounce from 'lodash/debounce';
import {
  applyControlValueOptions,
  determineClearValue as resolveClearValue,
  isControlEditable,
  useComputedLabel,
  useControlAppliedOptions,
  useFrameworkProps,
  useLabelAppliedOptions,
  useLayoutAppliedOptions,
} from '@chobantonov/jsonforms-vue-extended-renderers';
import { computed, inject, ref, type ComputedRef } from 'vue';
import { useStyles } from '../styles';
import { IsDynamicPropertyContext } from './inject';

export {
  applyControlValueOptions,
  isControlEditable,
  useControlAppliedOptions,
  useLayoutAppliedOptions,
} from '@chobantonov/jsonforms-vue-extended-renderers';

export const determineClearValue = (defaultValue: any) => {
  const useDefaultValue = inject<boolean>(IsDynamicPropertyContext, false);
  return resolveClearValue(useDefaultValue, defaultValue);
};

export const useShadcnProps = (appliedOptions: ComputedRef<any>) =>
  useFrameworkProps(appliedOptions, ['shadcn', 'shadcnVue']);

export const useShadcnControl = <
  T extends {
    schema: any;
    uischema: ControlElement;
    path: string;
    config: any;
    label: string;
    description: string;
    required: boolean;
    errors: string;
    data?: any;
    options?: any[];
    id: string;
    visible: boolean;
    enabled: boolean;
    readonly: boolean;
  },
  I extends {
    control: ComputedRef<T>;
  } & (DispatchPropsOfControl | DispatchPropsOfMultiEnumControl),
>(
  input: I,
  adaptValue: (target: any) => any = (v) => v,
  debounceWait?: number,
) => {
  const touched = ref(false);
  const appliedOptions = useControlAppliedOptions(input);
  const computedLabel = useComputedLabel(input, appliedOptions);
  const isFocused = ref(false);
  const styles = useStyles(input.control.value.uischema);
  const shadcnProps = useShadcnProps(appliedOptions);

  const changeEmitter =
    typeof debounceWait === 'number' && (input as DispatchPropsOfControl).handleChange
      ? debounce((input as DispatchPropsOfControl).handleChange, debounceWait)
      : (input as DispatchPropsOfControl).handleChange;

  const onChange = (value: any) => {
    if (changeEmitter) {
      const nextValue = applyControlValueOptions(
        value,
        input.control.value.schema,
        appliedOptions.value,
      );
      changeEmitter(input.control.value.path, adaptValue(nextValue));
    }
  };

  const handleFocus = () => {
    isFocused.value = true;
  };

  const handleBlur = () => {
    touched.value = true;
    isFocused.value = false;
    if (changeEmitter && (changeEmitter as any).flush) {
      (changeEmitter as any).flush();
    }
  };

  const filteredErrors = computed(() => {
    if (touched.value || !appliedOptions.value.enableFilterErrorsBeforeTouch) {
      return input.control.value.errors;
    }

    const errors = input.control.value.errors;
    if (!errors) {
      return '';
    }

    const keywords = appliedOptions.value.filterErrorKeywordsBeforeTouch;
    if (!Array.isArray(keywords) || keywords.length === 0) {
      return '';
    }

    const normalizedKeywords = keywords
      .filter((keyword) => typeof keyword === 'string')
      .map((keyword) => keyword.toLowerCase());
    if (normalizedKeywords.length === 0) {
      return '';
    }

    return errors
      .split('\n')
      .filter((message) => {
        const normalizedMessage = message.toLowerCase();
        return !normalizedKeywords.some((keyword) => normalizedMessage.includes(keyword));
      })
      .join('\n');
  });

  const persistentHint = computed(
    () =>
      !isDescriptionHidden(
        input.control.value.visible,
        input.control.value.description,
        isFocused.value,
        !!appliedOptions.value?.showUnfocusedDescription,
      ),
  );

  const controlWrapper = computed(() => {
    const { id, description, errors, label, visible, required } = input.control.value;
    return {
      id,
      description,
      errors: filteredErrors.value,
      label,
      computedLabel: computedLabel.value,
      visible,
      required,
      persistentHint: persistentHint.value,
    };
  });

  const overwrittenControl = computed(() => ({
    ...input.control.value,
    errors: filteredErrors.value,
  }));

  const clearable = computed(() =>
    appliedOptions.value.clearable !== undefined
      ? appliedOptions.value.clearable && input.control.value.enabled
      : isControlEditable(input.control.value),
  );

  return {
    ...input,
    control: overwrittenControl,
    appliedOptions,
    shadcnProps,
    clearable,
    computedLabel,
    controlWrapper,
    handleBlur,
    handleFocus,
    isFocused,
    onChange,
    persistentHint,
    styles,
    touched,
  };
};

export const useShadcnLayout = <
  T extends { config: any; uischema: UISchemaElement },
  I extends { layout: ComputedRef<T> },
>(
  input: I,
) => {
  const appliedOptions = useLayoutAppliedOptions(input);
  return {
    ...input,
    appliedOptions,
    shadcnProps: useShadcnProps(appliedOptions),
    styles: useStyles(input.layout.value.uischema),
  };
};

export const useShadcnLabel = <
  T extends { config: any; uischema: UISchemaElement },
  I extends { label: ComputedRef<T> },
>(
  input: I,
) => {
  const appliedOptions = useLabelAppliedOptions(input);
  return {
    ...input,
    appliedOptions,
    shadcnProps: useShadcnProps(appliedOptions),
    styles: useStyles(input.label.value.uischema),
  };
};
