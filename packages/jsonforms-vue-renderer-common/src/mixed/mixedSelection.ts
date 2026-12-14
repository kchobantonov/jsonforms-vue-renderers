import { createDefaultValue, type JsonSchema } from '@jsonforms/core';
import get from 'lodash/get';
import { useRetainedMixedTreeValue } from './mixedTreeValue';
import {
  needsDestructiveConfirmation,
  type ConfirmationConfig,
  type ConfirmationOptions,
} from '../interaction/confirmation';
import { computed, shallowRef, watch, type ComputedRef } from 'vue';
import {
  getJsonDataType,
  isNumericEditorType,
  schemaSupportsDataType,
  type JsonDataType,
  type SchemaRenderInfo,
} from './mixed';

interface MixedSelectionOptions {
  control: ComputedRef<{
    data: unknown;
    path: string;
    rootSchema: JsonSchema;
    visible: boolean;
    enabled: boolean;
    readonly?: boolean;
    config?: ConfirmationConfig;
    uischema: { options?: ConfirmationOptions };
  }>;
  branches: ComputedRef<SchemaRenderInfo[]>;
  clearable: () => boolean;
  formData: () => unknown;
  handleChange: (path: string, value: unknown) => void;
  onChange?: (type: string | null) => void;
}

export function useMixedSelection({
  control,
  branches,
  clearable,
  formData,
  handleChange,
  onChange,
}: MixedSelectionOptions) {
  const valueType = computed(() => getJsonDataType(control.value.data));
  const retainValue = useRetainedMixedTreeValue(() => control.value.path);
  const explicitNumericType = shallowRef<JsonDataType>();
  const selected = computed(() => {
    const type = explicitNumericType.value ?? valueType.value;
    return (
      branches.value.find((branch) => branch.label === type) ??
      branches.value.find((branch) => schemaSupportsDataType(branch.resolvedSchema.type, type))
    );
  });

  const arrayParent = computed(() => {
    const path = control.value.path.split('.');
    if (!/^\d+$/.test(path.pop() ?? '')) return undefined;
    const parent = path.length ? get(formData(), path) : formData();
    return Array.isArray(parent) ? parent : undefined;
  });
  const editable = computed(
    () => control.value.visible && control.value.enabled && !control.value.readonly,
  );
  const canClear = computed(
    () => editable.value && !arrayParent.value && !retainValue() && clearable(),
  );
  const pending = shallowRef<{
    type: string | null;
    path: string;
    data: unknown;
    array?: unknown[];
  }>();
  const needsConfirmation = computed(() => pending.value !== undefined);

  watch(
    [() => control.value.path, () => control.value.data, arrayParent, editable],
    ([path], [previousPath = path]) => {
      if (path !== previousPath || !isNumericEditorType(valueType.value)) {
        explicitNumericType.value = undefined;
      }
      pending.value = undefined;
    },
    { flush: 'sync' },
  );

  function commit(type: string | null) {
    const current = control.value;
    const branch = branches.value.find((entry) => entry.label === type);
    if (!editable.value || (type === null ? !canClear.value : !branch)) return;
    if (type === null ? current.data === undefined : type === selected.value?.label) return;

    if (isNumericEditorType(type) && isNumericEditorType(selected.value?.label)) {
      explicitNumericType.value = type;
      return;
    }

    explicitNumericType.value = isNumericEditorType(type) ? type : undefined;
    const data = branch ? createDefaultValue(branch.resolvedSchema, current.rootSchema) : undefined;
    handleChange(current.path, data);
    onChange?.(type);
  }

  function selectType(type: string | null) {
    const current = control.value;
    if (!editable.value || (type === null && !canClear.value)) return;
    if (type === selected.value?.label || (type === null && current.data === undefined)) return;
    if (type !== null && !branches.value.some((branch) => branch.label === type)) return;
    const keepsNumericValue =
      isNumericEditorType(type) && isNumericEditorType(selected.value?.label);
    if (
      !keepsNumericValue &&
      needsDestructiveConfirmation(
        current.data,
        'typeChange',
        'mixed',
        current.uischema.options,
        current.config,
      )
    ) {
      pending.value = { type, path: current.path, data: current.data, array: arrayParent.value };
      return;
    }
    commit(type);
  }

  function confirmTypeChange() {
    const request = pending.value;
    pending.value = undefined;
    if (
      request &&
      request.path === control.value.path &&
      Object.is(request.data, control.value.data) &&
      request.array === arrayParent.value
    ) {
      commit(request.type);
    }
  }

  function cancelTypeChange() {
    pending.value = undefined;
  }

  return {
    valueType,
    selected,
    canClear,
    needsConfirmation,
    selectType,
    confirmTypeChange,
    cancelTypeChange,
  };
}
