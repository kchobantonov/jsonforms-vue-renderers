import { getI18nKey, type ControlElement, type JsonSchema } from '@jsonforms/core';
import {
  useJsonForms,
  useJsonFormsControl,
  useTranslator,
  type RendererProps,
} from '@jsonforms/vue';
import cloneDeep from 'lodash/cloneDeep';
import isEqual from 'lodash/isEqual';
import isPlainObject from 'lodash/isPlainObject';
import { computed, nextTick, shallowRef, useId, watchEffect } from 'vue';
import { fittingBranchIndex } from './branchValidation';
import {
  cardBranchData,
  cardDiscardedData,
  cardDiscriminatorIndex,
  cardValueText,
  clearedBranchData,
  createBranchDefault,
  resolveCardChoices,
} from './choiceCards';
import { needsDestructiveConfirmation } from '../interaction/confirmation';
import { useOneOfEnclosing } from './oneOfEnclosing';
import { usePendingEdits } from '../interaction/pendingEdits';
import { watchUIDiagnostics } from '../validation/uiDiagnostics';
import { useControlAppliedOptions } from '../controls/controlOptions';

export function useChoiceCards(props: RendererProps<ControlElement>, restoreFocus: () => void) {
  const binding = useJsonFormsControl(props);
  const { control, handleChange } = binding;
  const form = useJsonForms();
  const appliedOptions = useControlAppliedOptions(binding);
  const t = useTranslator();
  const groupId = useId();
  const descriptionId = groupId + '-description';
  const errorId = groupId + '-error';
  const describedBy = computed(
    () =>
      [control.value.description && descriptionId, control.value.errors && errorId]
        .filter(Boolean)
        .join(' ') || undefined,
  );
  const model = computed(() => {
    const { schema, uischema, rootSchema, path } = control.value;
    return resolveCardChoices(schema, uischema, rootSchema, path, form.uischemas ?? []);
  });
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
  } = useOneOfEnclosing(() => control.value.schema);
  const enclosingLayout = computed(() =>
    model.value.branches.length > 0 ? branchEnclosingLayout.value : undefined,
  );
  type Target = { path: string; schema: JsonSchema; rootSchema: JsonSchema };
  type Selection = Target & { index: number | null; data: unknown };
  const chosen = shallowRef<Selection>();
  const cleared = computed(() => {
    const view = chosen.value;
    return (
      view?.index === null && sameTarget(view) && containsOnlyEnclosingFields(control.value.data)
    );
  });
  const selected = computed(() => {
    const { data, schema, rootSchema } = control.value;
    const { branches, values } = model.value;
    if (!branches.length) return values.findIndex((value) => isEqual(value, data));
    const view = chosen.value;
    if (cleared.value) return -1;
    const identified = cardDiscriminatorIndex(branches, data);
    if (identified >= 0) return identified;
    if (
      view &&
      view.index !== null &&
      sameTarget(view) &&
      (data !== undefined || view.data === undefined)
    )
      return view.index;
    return data === undefined ? -1 : fittingBranchIndex(form.core?.ajv, schema, rootSchema, data);
  });
  const canClear = computed(() => {
    if (!editable.value || appliedOptions.value.clearable === false) return false;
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
  const pending = shallowRef<Selection>();
  let selecting = false;

  function canSelect(index: number | null) {
    if (index === null) return canClear.value;
    return editable.value && cards.value[index]?.disabled === false && selected.value !== index;
  }

  function sameTarget(target: Target) {
    const { path, schema, rootSchema } = control.value;
    return (
      target.path === path &&
      isEqual(target.schema, schema) &&
      isEqual(target.rootSchema, rootSchema)
    );
  }

  function current(request: Selection) {
    return (
      sameTarget(request) && canSelect(request.index) && isEqual(request.data, control.value.data)
    );
  }

  watchEffect(() => {
    const view = chosen.value;
    if (view && !sameTarget(view)) chosen.value = undefined;
    else if (view?.index === null && !containsOnlyEnclosingFields(control.value.data))
      chosen.value = undefined;
    if (pending.value && !current(pending.value)) close();
  });

  function commit(index: number | null) {
    const { path, data, schema, rootSchema } = control.value;
    const { branches, values } = model.value;
    if (branches.length) {
      const next =
        index === null
          ? clearedBranchData(data, schema, branches, path, form.core?.data)
          : cardBranchData(data, createBranchDefault(branches[index], rootSchema), schema);
      chosen.value = { path, schema, rootSchema, index, data: next };
      if (!isEqual(data, next)) handleChange(path, next);
    } else {
      handleChange(path, index === null ? undefined : values[index]);
    }
    if (index === null) restoreFocus();
  }

  function shouldConfirm(index: number | null) {
    const { data, schema, uischema, config } = control.value;
    const { branches } = model.value;
    if (branches.length === 0) return false;
    const discarded = cardDiscardedData(data, schema, branches);
    if (index === null && isPlainObject(discarded) && Object.keys(discarded as object).length === 0)
      return false;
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
    if (selecting || pending.value || !canSelect(index)) return;
    selecting = true;
    try {
      const { path, schema, rootSchema } = control.value;
      const target = { path, schema, rootSchema };
      if (pendingEdits.pending.value && !(await pendingEdits.resolve())) return;
      if (!sameTarget(target) || !canSelect(index)) return;
      const request = { ...target, index, data: control.value.data };
      if (shouldConfirm(index)) {
        pending.value = cloneDeep(request);
        return;
      }
      await nextTick();
      if (current(request)) commit(index);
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
    enclosingLayout,
    enclosingSchema,
    dispatchProps,
    detail,
    selected,
    validationSchema,
    withoutEnclosingFields,
    confirm,
    close,
  };
}
