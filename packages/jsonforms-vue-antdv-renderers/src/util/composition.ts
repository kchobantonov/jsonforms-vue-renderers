import {
  computeLabel,
  isDescriptionHidden,
  type ControlElement,
  type DispatchPropsOfControl,
  type DispatchPropsOfMultiEnumControl,
  type UISchemaElement,
} from '@jsonforms/core';
import cloneDeep from 'lodash/cloneDeep';
import debounce from 'lodash/debounce';
import get from 'lodash/get';
import isPlainObject from 'lodash/isPlainObject';
import merge from 'lodash/merge';
import {
  computed,
  inject,
  ref,
  type ComputedRef,
} from 'vue';

import { useStyles } from '../styles';
import { IsDynamicPropertyContext } from './inject';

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

export const isControlEditable = (control: {
  enabled: boolean;
  readonly: boolean;
}) => control.enabled && !control.readonly;

export const determineClearValue = (defaultValue: any) => {
  const useDefaultValue = inject<boolean>(IsDynamicPropertyContext, false);
  return useDefaultValue ? defaultValue : undefined;
};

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

export const useAntdvProps = (appliedOptions: ComputedRef<any>) => {
  return (path: string) => {
    const props =
      get(appliedOptions.value?.antdv, path) ??
      get(appliedOptions.value?.antd, path);
    return props && isPlainObject(props) ? props : {};
  };
};

export const useAntdvControl = <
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
  const antdvProps = useAntdvProps(appliedOptions);

  const changeEmitter =
    typeof debounceWait === 'number' &&
    (input as DispatchPropsOfControl).handleChange
      ? debounce((input as DispatchPropsOfControl).handleChange, debounceWait)
      : (input as DispatchPropsOfControl).handleChange;

  const onChange = (value: any) => {
    if (changeEmitter) {
      changeEmitter(input.control.value.path, adaptValue(value));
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

  const filteredErrors = computed(() =>
    touched.value || !appliedOptions.value.enableFilterErrorsBeforeTouch
      ? input.control.value.errors
      : '',
  );

  const persistentHint = computed(() =>
    !isDescriptionHidden(
      input.control.value.visible,
      input.control.value.description,
      isFocused.value,
      !!appliedOptions.value?.showUnfocusedDescription,
    ),
  );

  const controlWrapper = computed(() => {
    const { id, description, errors, label, visible, required } =
      input.control.value;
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
    antdvProps,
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

export const useAntdvLayout = <
  T extends { config: any; uischema: UISchemaElement },
  I extends { layout: ComputedRef<T> },
>(
  input: I,
) => {
  const appliedOptions = useLayoutAppliedOptions(input);
  return {
    ...input,
    appliedOptions,
    antdvProps: useAntdvProps(appliedOptions),
    styles: useStyles(input.layout.value.uischema),
  };
};

export const useAntdvLabel = <
  T extends { config: any; uischema: UISchemaElement },
  I extends { label: ComputedRef<T> },
>(
  input: I,
) => {
  const appliedOptions = computed(() =>
    merge(
      {},
      cloneDeep(input.label.value.config),
      cloneDeep(input.label.value.uischema.options),
    ),
  );
  return {
    ...input,
    appliedOptions,
    antdvProps: useAntdvProps(appliedOptions),
    styles: useStyles(input.label.value.uischema),
  };
};
