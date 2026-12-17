import {
  isDescriptionHidden,
  type ControlElement,
  type DispatchPropsOfControl,
  type DispatchPropsOfMultiEnumControl,
  type JsonSchema,
  type UISchemaElement,
} from '@jsonforms/core';
import type { ErrorObject } from 'ajv';
import type { useJsonFormsControl } from '@jsonforms/vue';
import { computed, ref, type ComputedRef } from 'vue';
import { useArrayItemLabel } from '../collections/arrayItemLabel';
import { useArrayTranslations } from '../collections/arrayTranslations';
import { useDeferredChange } from '../interaction/useDeferredChange';
import { useControlErrorFiltering } from '../validation/controlErrorFiltering';
import {
  applyControlValueOptions,
  isControlEditable,
  useComputedLabel,
  useControlAppliedOptions,
  useLabelAppliedOptions,
  useLayoutAppliedOptions,
  withNativeTextPermissions,
  type NativeInputPermissions,
} from './controlOptions';
import { useMaskFormat } from './maskFormat';
import { useTextInput } from './textInput';

export function createRendererComposition<Presentation>(
  usePresentation: (
    appliedOptions: ReturnType<typeof useControlAppliedOptions>,
    uischema: UISchemaElement,
  ) => Presentation,
) {
  const useArrayControl = <
    T extends {
      label: string;
      required: boolean;
      config: any;
      uischema: UISchemaElement;
      schema: JsonSchema;
      data: any;
      childErrors: ErrorObject[];
      i18nKeyPrefix: string;
    },
    I extends { control: ComputedRef<T> },
  >(
    input: I,
  ) => {
    const appliedOptions = useControlAppliedOptions(input);
    const computedLabel = useComputedLabel(input, appliedOptions);

    const childLabelForIndex = useArrayItemLabel(input.control);

    const translations = useArrayTranslations(input.control);
    const overwrittenControl = computed(() => ({
      ...input.control.value,
      translations: translations.value,
    }));

    return {
      ...input,
      control: overwrittenControl,
      appliedOptions,
      childLabelForIndex,
      computedLabel,
      rawChildErrors: input.control.value.childErrors,
      ...usePresentation(appliedOptions, input.control.value.uischema),
    };
  };

  const useControl = <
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
    nativeProps?: (presentation: Presentation) => NativeInputPermissions,
  ) => {
    const touched = ref(false);
    const appliedOptions = useControlAppliedOptions(input);
    const computedLabel = useComputedLabel(input, appliedOptions);
    const isFocused = ref(false);
    const presentation = usePresentation(appliedOptions, input.control.value.uischema);
    const target = computed(() =>
      nativeProps
        ? withNativeTextPermissions(input.control.value, nativeProps(presentation))
        : input.control.value,
    );

    const {
      change: changeEmitter,
      flush,
      pendingValue,
    } = useDeferredChange(target, (input as DispatchPropsOfControl).handleChange, debounceWait);

    const onChange = (value: any, displayedValue?: string) => {
      if (changeEmitter) {
        const nextValue = applyControlValueOptions(
          value,
          input.control.value.schema,
          appliedOptions.value,
          input.control.value.data,
        );
        changeEmitter(input.control.value.path, adaptValue(nextValue), displayedValue);
      }
    };

    const handleFocus = () => {
      isFocused.value = true;
    };

    const handleBlur = () => {
      touched.value = true;
      isFocused.value = false;
      flush();
    };

    const filteredErrors = useControlErrorFiltering(input.control, touched);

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
      const { id, description, label, visible, required } = input.control.value;
      return {
        id,
        description,
        errors: appliedOptions.value.hideControlFeedback ? undefined : filteredErrors.value,
        label,
        computedLabel: computedLabel.value,
        visible,
        required,
        persistentHint: !appliedOptions.value.hideControlFeedback && persistentHint.value,
      };
    });

    const overwrittenControl = computed(() => ({
      ...target.value,
      errors: filteredErrors.value,
    }));

    const clearable = computed(() =>
      appliedOptions.value.clearable !== undefined
        ? appliedOptions.value.clearable && target.value.enabled
        : isControlEditable(target.value),
    );

    return {
      ...input,
      control: overwrittenControl,
      appliedOptions,
      clearable,
      computedLabel,
      controlWrapper,
      handleBlur,
      flushTextChange: flush,
      pendingTextValue: pendingValue,
      handleFocus,
      isFocused,
      onChange,
      persistentHint,
      ...presentation,
      touched,
    };
  };

  const useTextControl = (
    input: ReturnType<typeof useJsonFormsControl>,
    clearValue: string | undefined,
    {
      mask = false,
      nativeComposition = false,
      nativeProps,
    }: {
      mask?: boolean;
      nativeComposition?: boolean;
      nativeProps?: (presentation: Presentation, masked: boolean) => NativeInputPermissions;
    } = {},
  ) => {
    const maskFormat = mask
      ? useMaskFormat(useControlAppliedOptions(input), input.control)
      : undefined;
    const binding = useControl(
      input,
      (value) => value || clearValue,
      300,
      nativeProps && ((presentation) => nativeProps(presentation, !!maskFormat?.value)),
    );
    const { control, appliedOptions, flushTextChange, onChange, pendingTextValue } = binding;
    const text = useTextInput(
      control,
      appliedOptions,
      flushTextChange,
      onChange,
      maskFormat,
      pendingTextValue,
      nativeComposition,
    );
    return { ...binding, text, maskFormat };
  };

  const useLayout = <
    T extends { config: any; uischema: UISchemaElement },
    I extends { layout: ComputedRef<T> },
  >(
    input: I,
  ) => {
    const appliedOptions = useLayoutAppliedOptions(input);
    return {
      ...input,
      appliedOptions,
      ...usePresentation(appliedOptions, input.layout.value.uischema),
    };
  };

  const useLabel = <
    T extends { config: any; uischema: UISchemaElement },
    I extends { label: ComputedRef<T> },
  >(
    input: I,
  ) => {
    const appliedOptions = useLabelAppliedOptions(input);
    return {
      ...input,
      appliedOptions,
      ...usePresentation(appliedOptions, input.label.value.uischema),
    };
  };

  return { useArrayControl, useControl, useTextControl, useLayout, useLabel };
}
