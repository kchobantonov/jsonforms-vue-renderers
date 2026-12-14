import {
  createCombinatorRenderInfos,
  type CombinatorSubSchemaRenderInfo,
  type ControlElement,
  type JsonSchema,
} from '@jsonforms/core';
import {
  useJsonForms,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import isPlainObject from 'lodash/isPlainObject';
import { computed, shallowRef, watchEffect } from 'vue';
import { useControlAppliedOptions } from '../controls/controlOptions';
import { needsDestructiveConfirmation } from '../interaction/confirmation';
import { usePendingEdits } from '../interaction/pendingEdits';
import { fittingBranchIndex } from './branchValidation';
import {
  cardBranchData,
  cardDiscardedData,
  cardDiscriminatorIndex,
  clearedBranchData,
  createBranchDefault,
} from './choiceCards';
import { useOneOfEnclosing } from './oneOfEnclosing';

export function useOneOfSelection(props: RendererProps<ControlElement>, restoreFocus: () => void) {
  const binding = useJsonFormsControl(props);
  const { control, handleChange } = binding;
  const root = useJsonForms();
  const pendingEdits = usePendingEdits(root);
  const appliedOptions = useControlAppliedOptions(binding);
  const t = useTranslator();
  const editable = computed(
    () => control.value.visible && control.value.enabled && !control.value.readonly,
  );
  const placeholder = computed(
    () => appliedOptions.value.placeholder ?? t.value('oneOf.chooseKind', 'Select an option'),
  );
  const dispatchProps = computed(() => {
    const { path, enabled, readonly, cells, renderers } = control.value;
    return { path, enabled, readonly, cells, renderers };
  });
  const {
    schema: enclosingSchema,
    layout: enclosingLayout,
    containsOnlyEnclosingFields: onlyEnclosing,
    withoutEnclosingFields: withoutEnclosing,
  } = useOneOfEnclosing(() => control.value.schema);
  const infos = computed(() => {
    const { schema, rootSchema, uischema, path } = control.value;
    return createCombinatorRenderInfos(
      schema.oneOf ?? [],
      rootSchema,
      'oneOf',
      uischema,
      path,
      root.uischemas ?? [],
    );
  });
  const branches = computed(() => infos.value.map(({ schema }) => schema));
  const identified = computed(() => cardDiscriminatorIndex(branches.value, control.value.data));
  const fittingIndex = computed(() => {
    const { data, schema, rootSchema } = control.value;
    return fittingBranchIndex(root.core?.ajv, schema, rootSchema, data);
  });

  type Target = { path: string; schema: JsonSchema; rootSchema: JsonSchema };
  type Selection = Target & { index: number | null; value: unknown };
  const chosen = shallowRef<Selection>();
  const pending = shallowRef<Selection>();
  let changing = false;
  const selectionDisabled = computed(() => !editable.value || !!pending.value);

  function sameTarget(target: Target) {
    const { path, schema, rootSchema } = control.value;
    return (
      target.path === path &&
      isEqual(target.schema, schema) &&
      isEqual(target.rootSchema, rootSchema)
    );
  }

  const selected = computed(() => {
    if (infos.value.length === 1) return 0;
    const { data } = control.value;
    const view = chosen.value;
    if (view?.index === null && sameTarget(view) && onlyEnclosing(data)) return null;
    if (identified.value >= 0) return identified.value;
    if (
      view &&
      view.index !== null &&
      sameTarget(view) &&
      (data !== undefined || view.value === undefined)
    )
      return view.index;
    return data !== undefined && fittingIndex.value >= 0 ? fittingIndex.value : null;
  });
  const showClear = computed(
    () => editable.value && appliedOptions.value.clearable !== false && selected.value !== null,
  );
  const labels = computed(() => infos.value.map(branchLabel));
  const detail = computed(() =>
    selected.value === null ? undefined : infos.value[selected.value],
  );
  const branch = computed(() => {
    const info = detail.value;
    if (!info) return;
    return {
      ...dispatchProps.value,
      schema: info.schema,
      uischema: withoutEnclosing(info.uischema),
      validationSchema: control.value.schema.oneOf?.[selected.value!],
      validateActiveBranch: control.value.uischema.options?.validateActiveBranch as
        | boolean
        | undefined,
    };
  });

  watchEffect(() => {
    const view = chosen.value;
    const data = control.value.data;
    if (
      view &&
      (!sameTarget(view) ||
        (view.index === null && !onlyEnclosing(data)) ||
        (view.index !== null &&
          ((identified.value >= 0 && identified.value !== view.index) ||
            (data === undefined && view.value !== undefined))))
    ) {
      chosen.value = undefined;
    }
    if (pending.value && !current(pending.value)) close();
  });

  function branchLabel(info: CombinatorSubSchemaRenderInfo, index: number) {
    const prefix = (info.schema as JsonSchema & { i18n?: string }).i18n;
    const fallback =
      info.label === `oneOf-${index}`
        ? t.value('oneOf.branch', `Option ${index + 1}`, { index: index + 1 })
        : info.label;
    return t.value(typeof prefix === 'string' && prefix ? `${prefix}.label` : info.label, fallback);
  }

  function canSelect(index: number | null) {
    return (
      editable.value &&
      index !== selected.value &&
      (index === null ? appliedOptions.value.clearable !== false : !!infos.value[index])
    );
  }

  function current(request: Selection) {
    return (
      sameTarget(request) && canSelect(request.index) && isEqual(request.value, control.value.data)
    );
  }

  async function requestChange(index: number | null) {
    if (changing || pending.value || !canSelect(index)) return;
    changing = true;
    try {
      const { path, schema, rootSchema } = control.value;
      const target = { path, schema, rootSchema };
      if (pendingEdits.pending.value && !(await pendingEdits.resolve())) return;
      if (!sameTarget(target) || !canSelect(index)) return;
      const { data, config, uischema } = control.value;
      const discarded = cardDiscardedData(data, schema, branches.value);
      const losesValue =
        discarded !== undefined &&
        (!isPlainObject(discarded) || Object.keys(discarded as object).length > 0);
      if (
        losesValue &&
        needsDestructiveConfirmation(
          discarded,
          'branchChange',
          'oneOf',
          uischema.options,
          config,
          cardDiscardedData(data, schema, branches.value, true),
        )
      ) {
        pending.value = cloneDeep({ ...target, index, value: data });
      } else {
        commit(index);
      }
    } finally {
      changing = false;
    }
  }

  function commit(index: number | null) {
    const { path, schema, rootSchema, data } = control.value;
    const value =
      index === null
        ? clearedBranchData(data, schema, branches.value, path, root.core?.data)
        : cardBranchData(data, createBranchDefault(infos.value[index].schema, rootSchema), schema);
    chosen.value = { index, path, schema, rootSchema, value };
    if (!isEqual(data, value)) handleChange(path, value);
    restoreFocus();
  }

  function close() {
    pending.value = undefined;
    restoreFocus();
  }
  function confirm() {
    const request = pending.value;
    pending.value = undefined;
    if (request && current(request)) commit(request.index);
    else restoreFocus();
  }

  const showTabs = computed(() => {
    const options = control.value.uischema.options;
    return labels.value.length > 1 && (options?.format === 'tabs' || options?.variant === 'tab');
  });
  const showDropdown = computed(() => labels.value.length > 1 && !showTabs.value);
  const options = computed(() =>
    labels.value.map((label, index) => ({ label, value: String(index) })),
  );
  const value = computed(() => (selected.value === null ? undefined : String(selected.value)));
  const confirmation = computed(() => ({
    title: t.value('confirm.branchChange.title', 'Change selection?'),
    message: t.value(
      'confirm.branchChange.message',
      'Changing the selection will discard the current branch details.',
    ),
    cancel: t.value('confirm.decline', 'Cancel'),
    accept: t.value('confirm.accept', 'Confirm'),
  }));
  function selectValue(value: unknown) {
    if (typeof value === 'string' && value !== '') return requestChange(Number(value));
  }
  return {
    binding,
    control,
    placeholder,
    dispatchProps,
    enclosingSchema,
    enclosingLayout,
    selectionDisabled,
    selected,
    showClear,
    labels,
    branch,
    pending,
    requestChange,
    close,
    confirm,
    showTabs,
    showDropdown,
    options,
    value,
    confirmation,
    selectValue,
  };
}
