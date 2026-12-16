import type { JsonSchema } from '@jsonforms/core';
import get from 'lodash/get';
import isEqual from 'lodash/isEqual';
import cloneDeep from 'lodash/cloneDeep';
import { nearestArrayItem } from '../collections/arrayItemPath';
import { createInitialValue } from '../objects/objectPropertyDefaults';
import { useRetainedMixedTreeValue } from './mixedTreeValue';
import {
  needsDestructiveConfirmation,
  type ConfirmationConfig,
  type ConfirmationOptions,
} from '../interaction/confirmation';
import {
  computed,
  getCurrentScope,
  onScopeDispose,
  shallowRef,
  watch,
  type ComputedRef,
} from 'vue';
import type { usePendingEdits } from '../interaction/pendingEdits';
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
  pendingEdits?: Pick<ReturnType<typeof usePendingEdits>, 'pending' | 'resolve'>;
  onChange?: (type: string | null) => void;
}

export function useMixedSelection({
  control,
  branches,
  clearable,
  formData,
  handleChange,
  pendingEdits,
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
  const owningItem = computed(() => nearestArrayItem(formData(), control.value.path));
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
    item: unknown;
  }>();
  const needsConfirmation = computed(() => pending.value !== undefined);
  let changing = false;
  let disposed = false;
  if (getCurrentScope()) onScopeDispose(() => (disposed = true));

  watch(
    [() => control.value.path, () => control.value.data, arrayParent, owningItem, editable],
    ([path], [previousPath = path]) => {
      if (path !== previousPath || !isNumericEditorType(valueType.value)) {
        explicitNumericType.value = undefined;
      }
      pending.value = undefined;
    },
    { flush: 'sync' },
  );
  watch(
    () => control.value.rootSchema,
    (schema, previous) => {
      if (pending.value && !isEqual(schema, previous)) pending.value = undefined;
    },
    { flush: 'sync' },
  );

  function canSelect(type: string | null) {
    if (!editable.value || type === selected.value?.label) return false;
    return type === null
      ? canClear.value && control.value.data !== undefined
      : branches.value.some((branch) => branch.label === type);
  }

  function commit(type: string | null) {
    if (!canSelect(type)) return;
    const current = control.value;
    const branch = branches.value.find((entry) => entry.label === type);

    if (isNumericEditorType(type) && isNumericEditorType(selected.value?.label)) {
      explicitNumericType.value = type;
      return;
    }

    explicitNumericType.value = isNumericEditorType(type) ? type : undefined;
    const data = branch ? createInitialValue(branch.resolvedSchema, current.rootSchema) : undefined;
    handleChange(current.path, data);
    onChange?.(type);
  }

  function prepareTypeChange(type: string | null) {
    const current = control.value;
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
      pending.value = {
        type,
        path: current.path,
        data: current.data,
        array: arrayParent.value,
        item: owningItem.value,
      };
      return;
    }
    commit(type);
  }

  async function selectAfterPendingEdits(
    type: string,
    resolve: NonNullable<MixedSelectionOptions['pendingEdits']>['resolve'],
  ) {
    const { path, rootSchema } = control.value;
    let data: unknown;
    let array: unknown[] | undefined;
    let item: unknown;
    changing = true;
    try {
      const settled = await resolve(() => {
        data = cloneDeep(control.value.data);
        array = arrayParent.value;
        item = owningItem.value;
      });
      const current = control.value;
      if (!settled || disposed || current.path !== path || current.rootSchema !== rootSchema)
        return;
      if (array !== arrayParent.value || !Object.is(item, owningItem.value)) return;
      if (!isEqual(data, current.data) || !canSelect(type)) return;
      prepareTypeChange(type);
    } finally {
      changing = false;
    }
  }

  function selectType(type: string | null) {
    if (disposed || changing || pending.value || !canSelect(type)) return;
    // Clearing intentionally supersedes an earlier draft under the clear-value contract.
    if (type !== null && pendingEdits?.pending.value)
      return selectAfterPendingEdits(type, pendingEdits.resolve);
    prepareTypeChange(type);
  }

  function confirmTypeChange() {
    const request = pending.value;
    pending.value = undefined;
    if (
      request &&
      request.path === control.value.path &&
      Object.is(request.data, control.value.data) &&
      request.array === arrayParent.value &&
      Object.is(request.item, owningItem.value)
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
