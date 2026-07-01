import {
  computeLabel,
  type UISchemaElement,
} from '@jsonforms/core';
import cloneDeep from 'lodash/cloneDeep';
import get from 'lodash/get';
import isPlainObject from 'lodash/isPlainObject';
import merge from 'lodash/merge';
import { computed, type ComputedRef } from 'vue';

export const useControlAppliedOptions = <
  T extends { config: any; uischema: UISchemaElement },
  I extends { control: ComputedRef<T> },
>(
  input: I,
) =>
  computed(() =>
    merge(
      {},
      cloneDeep(input.control.value.config),
      cloneDeep(input.control.value.uischema.options),
    ),
  );

export const useLayoutAppliedOptions = <
  T extends { config: any; uischema: UISchemaElement },
  I extends { layout: ComputedRef<T> },
>(
  input: I,
) =>
  computed(() =>
    merge(
      {},
      cloneDeep(input.layout.value.config),
      cloneDeep(input.layout.value.uischema.options),
    ),
  );

export const useLabelAppliedOptions = <
  T extends { config: any; uischema: UISchemaElement },
  I extends { label: ComputedRef<T> },
>(
  input: I,
) =>
  computed(() =>
    merge(
      {},
      cloneDeep(input.label.value.config),
      cloneDeep(input.label.value.uischema.options),
    ),
  );

export const isControlEditable = (control: {
  enabled: boolean;
  readonly: boolean;
}) => control.enabled && !control.readonly;

export const determineClearValue = (
  useDefaultValue: boolean,
  defaultValue: any,
) => (useDefaultValue ? defaultValue : undefined);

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

export const useFrameworkProps = (
  appliedOptions: ComputedRef<any>,
  optionKeys: string[],
) => {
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
