import { computeLabel, type UISchemaElement } from '@jsonforms/core';
import cloneDeep from 'lodash/cloneDeep';
import get from 'lodash/get';
import isPlainObject from 'lodash/isPlainObject';
import merge from 'lodash/merge';
import { computed, type ComputedRef } from 'vue';

/**
 * Renderer-agnostic defaults shared by every renderer set.
 *
 * These match the defaults used by the Vuetify demo and web component so a
 * form behaves consistently when it moves between renderer families.
 */
export const defaultJsonFormsOptions = {
  restrict: true,
  trim: false,
  showUnfocusedDescription: false,
  hideRequiredAsterisk: true,
  collapseNewItems: false,
  breakHorizontal: false,
  initCollapsed: false,
  hideAvatar: false,
  hideArraySummaryValidation: false,
  enableFilterErrorsBeforeTouch: false,
  filterErrorKeywordsBeforeTouch: ['required'],
  allowAdditionalPropertiesIfMissing: false,
  hideCheckboxLabel: false,
} as const;

export const mergeAppliedOptions = (
  config?: Record<string, any> | null,
  uiSchemaOptions?: Record<string, any> | null,
): Record<string, any> =>
  merge({}, cloneDeep(defaultJsonFormsOptions), cloneDeep(config), cloneDeep(uiSchemaOptions));

/**
 * Applies options which affect the stored value, not only the rendered input.
 *
 * Native maxlength attributes remain useful for keyboard input, while this
 * guard also covers paste, component events, and programmatic updates.
 */
export const applyControlValueOptions = (
  value: unknown,
  schema: { maxLength?: number } | undefined,
  appliedOptions: Record<string, any> | undefined,
  previous?: unknown,
) => {
  if (typeof value !== 'string') {
    return value;
  }

  let nextValue = appliedOptions?.trim ? value.trim() : value;
  if (
    appliedOptions?.restrict &&
    Number.isInteger(schema?.maxLength) &&
    (schema?.maxLength ?? -1) >= 0
  ) {
    const characters = Array.from(nextValue);
    const previousText =
      typeof previous === 'string' ? (appliedOptions.trim ? previous.trim() : previous) : '';
    const maxLength = schema!.maxLength!;
    if (characters.length > maxLength && characters.length >= Array.from(previousText).length) {
      nextValue = characters.slice(0, maxLength).join('');
    }
  }
  return nextValue;
};

export const useControlAppliedOptions = <
  T extends { config: any; uischema: UISchemaElement },
  I extends { control: ComputedRef<T> },
>(
  input: I,
) =>
  computed(() =>
    mergeAppliedOptions(input.control.value.config, input.control.value.uischema.options),
  );

export const useLayoutAppliedOptions = <
  T extends { config: any; uischema: UISchemaElement },
  I extends { layout: ComputedRef<T> },
>(
  input: I,
) =>
  computed(() =>
    mergeAppliedOptions(input.layout.value.config, input.layout.value.uischema.options),
  );

export const useLabelAppliedOptions = <
  T extends { config: any; uischema: UISchemaElement },
  I extends { label: ComputedRef<T> },
>(
  input: I,
) =>
  computed(() => mergeAppliedOptions(input.label.value.config, input.label.value.uischema.options));

export const isControlEditable = (control: { enabled: boolean; readonly: boolean }) =>
  control.enabled && !control.readonly;

export const determineClearValue = (useDefaultValue: boolean, defaultValue: any) =>
  useDefaultValue ? defaultValue : undefined;

export const useComputedLabel = <
  T extends { label: string; required: boolean },
  I extends { control: ComputedRef<T> },
>(
  input: I,
  appliedOptions: ReturnType<typeof useControlAppliedOptions>,
) =>
  computed(() =>
    computeLabel(
      input.control.value.label,
      input.control.value.required,
      !!appliedOptions.value?.hideRequiredAsterisk,
    ),
  );

export const useFrameworkProps = (appliedOptions: ComputedRef<any>, optionKeys: string[]) => {
  return (path: string) => {
    for (const optionKey of optionKeys) {
      const props = get(appliedOptions.value?.[optionKey], path);
      if (props && isPlainObject(props)) {
        return props;
      }
    }
    return {};
  };
};

export const controlInputId = ({ id }: { id: string }) => `${id}-input`;
export const inputId = ({ id }: { id?: string }) => (id ? controlInputId({ id }) : undefined);
