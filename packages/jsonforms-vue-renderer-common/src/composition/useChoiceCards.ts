import { getI18nKey, type ControlElement } from '@jsonforms/core';
import {
  useJsonForms,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import isEqual from 'lodash/isEqual';
import isPlainObject from 'lodash/isPlainObject';
import { computed, nextTick, onScopeDispose, shallowRef, useId, watchEffect } from 'vue';
import {
  snapshotBranchRequest,
  useBranchSelection,
  type BranchRequest,
} from './useBranchSelection';
import {
  branchSwitchData,
  cardDiscardedData,
  cardValueText,
  clearedBranchData,
  resolveCardChoices,
} from './choiceCards';
import { needsDestructiveConfirmation } from '../interaction/confirmation';
import { useOneOfEnclosing, useReferencedEnclosingSchema } from './oneOfEnclosing';
import { useOneOfSelectorErrors } from './useOneOfSelectorErrors';
import { usePendingEdits } from '../interaction/pendingEdits';
import { watchUIDiagnostics } from '../validation/uiDiagnostics';
import { useControlAppliedOptions } from '../controls/controlOptions';
import { authoredReferenceSchema } from '../objects/schemaConjunction';
import { useAuthoredReadonly } from '../controls/useAuthoredReadonly';

export function useChoiceCards(props: RendererProps<ControlElement>, restoreFocus: () => void) {
  const binding = useJsonFormsControl(props);
  const { handleChange } = binding;
  const authored = () => authoredReferenceSchema(props.schema, props.uischema);
  const control = useAuthoredReadonly(binding.control, authored);
  const enclosing = useReferencedEnclosingSchema(() => control.value, authored);
  const form = useJsonForms();
  const appliedOptions = useControlAppliedOptions(binding);
  const t = useTranslator();
  const groupId = useId();
  const descriptionId = groupId + '-description';
  const errorId = groupId + '-error';
  const model = computed(() => {
    const { schema, uischema, rootSchema, path } = control.value;
    return resolveCardChoices(
      schema,
      uischema,
      rootSchema,
      path,
      form.uischemas ?? [],
      form.core?.ajv,
    );
  });
  const errors = useOneOfSelectorErrors(
    props,
    () => control.value,
    () => model.value.branches,
  );
  const describedBy = computed(
    () =>
      [control.value.description && descriptionId, errors.value && errorId]
        .filter(Boolean)
        .join(' ') || undefined,
  );
  watchUIDiagnostics(() => (control.value.visible ? model.value.diagnostics : []));
  const editable = computed(
    () => control.value.visible && control.value.enabled && !control.value.readonly,
  );
  const dispatchProps = computed(() => {
    const { path, enabled, readonly, renderers, cells } = control.value;
    return { path, enabled, readonly, renderers, cells };
  });
  const {
    schema: enclosingSchema,
    layout: branchEnclosingLayout,
    containsOnlyEnclosingFields,
    withoutEnclosingFields,
  } = useOneOfEnclosing(
    () => enclosing.value,
    () => model.value.branches,
  );
  const enclosingLayout = computed(() =>
    model.value.branches.length > 0 ? branchEnclosingLayout.value : undefined,
  );
  const {
    chosen,
    cleared,
    selected: branchIndex,
    beginRequest,
    matchesRequest,
  } = useBranchSelection(
    () => control.value,
    () => model.value.branches,
    containsOnlyEnclosingFields,
    () => form.core?.ajv,
    () => form.core?.data,
  );
  const showSelector = computed(() => model.value.branches.length !== 1);
  const selected = computed(() => {
    const { branches, values } = model.value;
    if (!showSelector.value) return 0;
    return branches.length
      ? (branchIndex.value ?? -1)
      : values.findIndex((value) => isEqual(value, control.value.data));
  });
  const canClear = computed(() => {
    if (!showSelector.value || !editable.value || appliedOptions.value.clearable === false)
      return false;
    return model.value.branches.length ? selected.value >= 0 : control.value.data !== undefined;
  });
  const cards = computed(() => {
    const { schema, uischema, path } = control.value;
    return model.value.choices.map((card, index) => {
      const active = selected.value === index;
      const id = groupId + '-' + index;
      return {
        active,
        id,
        labelId: id + '-label',
        disabled: !editable.value || card.disabled,
        label:
          t.value(
            card.i18n
              ? card.i18n + '.label'
              : getI18nKey(schema, uischema, path, `choices.${index}.label`),
            card.label,
          ) ?? card.label,
        presentation: active ? card.selectedContent : card.content,
        classes: {
          'jsonforms-card-selected': active,
          'jsonforms-card-show-radio': uischema.options?.showRadio === true,
        },
      };
    });
  });
  const detail = computed(() => model.value.choices[selected.value]?.detail);
  const validationSchema = computed(() => control.value.schema.oneOf?.[selected.value]);
  const invalidValue = computed(() => {
    const { data } = control.value;
    if (selected.value >= 0 || data === undefined) return '';
    if (model.value.branches.length && cleared.value) return '';
    const value = cardValueText(data);
    return t
      .value('enum.invalidValue', 'Current value: {value}', { value })
      .replace('{value}', () => value);
  });
  const pendingEdits = usePendingEdits(form);
  const pending = shallowRef<BranchRequest>();
  let selecting = false;
  let disposed = false;
  onScopeDispose(() => (disposed = true));

  function canSelect(index: number | null) {
    if (index === null) return canClear.value;
    return editable.value && cards.value[index]?.disabled === false && selected.value !== index;
  }

  function current(request: BranchRequest) {
    return !disposed && canSelect(request.index) && matchesRequest(request);
  }

  watchEffect(() => {
    if (pending.value && !current(pending.value)) close();
  });

  function commit(index: number | null) {
    const { path, data, schema, rootSchema } = control.value;
    const { branches, values } = model.value;
    if (branches.length) {
      const next =
        index === null
          ? clearedBranchData(data, enclosing.value, branches, path, form.core?.data)
          : branchSwitchData(data, enclosing.value, rootSchema, branches, index);
      const changed = !isEqual(data, next);
      chosen.value = { path, schema, rootSchema, index, data: changed ? next : data };
      if (changed) handleChange(path, next);
    } else {
      handleChange(path, index === null ? undefined : values[index]);
    }
    if (index === null) restoreFocus();
  }

  function shouldConfirm() {
    const { data, uischema, config } = control.value;
    const schema = enclosing.value;
    const { branches } = model.value;
    if (branches.length === 0) return false;
    const discarded = cardDiscardedData(data, schema, branches);
    if (isPlainObject(discarded) && Object.keys(discarded as object).length === 0) return false;
    return needsDestructiveConfirmation(
      discarded,
      'branchChange',
      'oneOf',
      uischema.options,
      config,
      cardDiscardedData(data, schema, branches, true),
    );
  }

  async function select(index: number | null) {
    if (disposed || selecting || pending.value || !canSelect(index)) return;
    selecting = true;
    try {
      const { request, settlement } = beginRequest(index, pendingEdits);
      if (settlement && !(await settlement)) return;
      await nextTick();
      if (!current(request)) return;
      if (shouldConfirm()) {
        pending.value = snapshotBranchRequest(request);
        return;
      }
      commit(index);
    } finally {
      selecting = false;
    }
  }

  function close() {
    const wasClearing = pending.value?.index === null;
    pending.value = undefined;
    if (wasClearing) restoreFocus();
  }

  function confirm() {
    const request = pending.value;
    pending.value = undefined;
    if (request && current(request)) commit(request.index);
    else if (request?.index === null) restoreFocus();
  }

  return {
    control,
    groupId,
    cards,
    descriptionId,
    describedBy,
    canClear,
    pending,
    select,
    invalidValue,
    errorId,
    errors,
    enclosingLayout,
    enclosingSchema,
    dispatchProps,
    showSelector,
    detail,
    selected,
    validationSchema,
    withoutEnclosingFields,
    confirm,
    close,
  };
}
