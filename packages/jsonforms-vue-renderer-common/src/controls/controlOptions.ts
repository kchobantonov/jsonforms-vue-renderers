import { computeLabel, type UISchemaElement } from '@jsonforms/core';
import cloneDeep from 'lodash/cloneDeep';
import get from 'lodash/get';
import isPlainObject from 'lodash/isPlainObject';
import merge from 'lodash/merge';
import { computed, type ComputedRef } from 'vue';

/** Renderer-agnostic defaults shared by the renderer sets. */
export const defaultJsonFormsOptions = {
  restrict: true,
  trim: false,
  showUnfocusedDescription: false,
  hideRequiredAsterisk: false,
  collapseNewItems: false,
  breakHorizontal: false,
  initCollapsed: false,
  hideAvatar: false,
  hideArraySummaryValidation: false,
  enableFilterErrorsBeforeTouch: false,
  filterErrorKeywordsBeforeTouch: [],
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
  if (typeof value !== 'string') return value;

  const trim = appliedOptions?.trim;
  const next = trimControlText(value, trim);
  const limit = schema?.maxLength;
  if (!appliedOptions?.restrict || !validTextLimit(limit)) return next;

  const previousText = typeof previous === 'string' ? previous : '';
  return limitCodePoints(next, trimControlText(previousText, trim), limit);
};

function trimControlText(value: string, enabled: unknown) {
  return enabled ? value.trim() : value;
}

function validTextLimit(limit: number | undefined): limit is number {
  return limit !== undefined && Number.isInteger(limit) && limit >= 0;
}

function limitCodePoints(next: string, previous: string, limit: number) {
  const characters = Array.from(next);
  // Let the user shorten an imported value even if one edit does not fix it.
  if (characters.length <= limit || characters.length < Array.from(previous).length) return next;
  return characters.slice(0, limit).join('');
}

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

export const isReadonlyInputDisabled = (control: {
  enabled: boolean;
  readonly: boolean;
  config?: { separateReadonlyFromDisabled?: boolean };
}) =>
  !control.enabled || (control.readonly && control.config?.separateReadonlyFromDisabled !== true);

export type NativeInputPermissions = { disabled?: unknown; readonly?: unknown };

export function withNativeTextPermissions<T extends { enabled: boolean; readonly: boolean }>(
  control: T,
  native: NativeInputPermissions,
) {
  return {
    ...control,
    enabled: control.enabled && native.disabled !== true,
    readonly: control.readonly || native.readonly === true,
  };
}

export function nativeInputPermissions(
  control: Omit<Parameters<typeof isReadonlyInputDisabled>[0], 'readonly'> & { readonly?: boolean },
  native: NativeInputPermissions,
) {
  return {
    disabled:
      isReadonlyInputDisabled({ ...control, readonly: !!control.readonly }) ||
      native.disabled === true,
    readonly: !!control.readonly || native.readonly === true,
  };
}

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
