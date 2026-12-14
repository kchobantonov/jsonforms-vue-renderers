import {
  Resolve,
  arrayDefaultTranslations,
  composePaths,
  defaultJsonFormsI18nState,
  getArrayTranslations,
  getFirstPrimitiveProp,
  isDescriptionHidden,
  type ControlElement,
  type DispatchPropsOfControl,
  type DispatchPropsOfMultiEnumControl,
  type JsonFormsSubStates,
  type JsonSchema,
  type UISchemaElement,
} from '@jsonforms/core';
import type { ErrorObject } from 'ajv';
import { computed, inject, ref, type ComputedRef } from 'vue';
import { useDeferredChange } from '../interaction/useDeferredChange';
import {
  applyControlValueOptions,
  isControlEditable,
  useComputedLabel,
  useControlAppliedOptions,
  useLabelAppliedOptions,
  useLayoutAppliedOptions,
} from './controlOptions';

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

    const childLabelPath = computed(() => {
      const { schema, uischema } = input.control.value;
      return (
        uischema.options?.elementLabelProp ??
        uischema.options?.childLabelProp ??
        getFirstPrimitiveProp(schema)
      );
    });
    const childLabelForIndex = (index: number | null) => {
      if (index === null) return '';
      const childLabelProp = childLabelPath.value;
      if (!childLabelProp) return `${index}`;

      const labelValue = Resolve.data(
        input.control.value.data,
        composePaths(`${index}`, childLabelProp),
      );
      if (labelValue === undefined || labelValue === null || Number.isNaN(labelValue)) return '';
      return `${labelValue}`;
    };

    const filteredChildErrors = computed<ErrorObject[]>(() =>
      appliedOptions.value?.enableFilterErrorsBeforeTouch ? [] : input.control.value.childErrors,
    );
    const jsonforms = inject<JsonFormsSubStates>('jsonforms');
    const translations = getArrayTranslations(
      jsonforms?.i18n?.translate ?? defaultJsonFormsI18nState.translate,
      arrayDefaultTranslations,
      input.control.value.i18nKeyPrefix,
      input.control.value.label,
    );
    const overwrittenControl = computed(() => ({
      ...input.control.value,
      childErrors: filteredChildErrors.value,
      translations,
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
  ) => {
    const touched = ref(false);
    const appliedOptions = useControlAppliedOptions(input);
    const computedLabel = useComputedLabel(input, appliedOptions);
    const isFocused = ref(false);
    const presentation = usePresentation(appliedOptions, input.control.value.uischema);

    const {
      change: changeEmitter,
      flush,
      pendingValue,
    } = useDeferredChange(
      input.control,
      (input as DispatchPropsOfControl).handleChange,
      debounceWait,
    );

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

  return { useArrayControl, useControl, useLayout, useLabel };
}
