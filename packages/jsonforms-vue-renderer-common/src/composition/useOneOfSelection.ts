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
import isEqual from 'lodash/isEqual';
import isPlainObject from 'lodash/isPlainObject';
import {
  computed,
  nextTick,
  onScopeDispose,
  shallowRef,
  useTemplateRef,
  watchEffect,
  type ComponentPublicInstance,
} from 'vue';
import { useControlAppliedOptions } from '../controls/controlOptions';
import { needsDestructiveConfirmation } from '../interaction/confirmation';
import { usePendingEdits } from '../interaction/pendingEdits';
import {
  snapshotBranchRequest,
  useBranchSelection,
  type BranchRequest,
} from './useBranchSelection';
import { branchSwitchData, cardDiscardedData, clearedBranchData } from './choiceCards';
import { useOneOfEnclosing, useReferencedEnclosingSchema } from './oneOfEnclosing';
import { useOneOfSelectorErrors } from './useOneOfSelectorErrors';
import { resolveBranchReference } from './branchReference';
import { authoredReferenceSchema } from '../objects/schemaConjunction';
import { useAuthoredReadonly } from '../controls/useAuthoredReadonly';

export function useOneOfSelection(
  props: RendererProps<ControlElement>,
  restoreFocus = useOneOfSelectorFocus(),
) {
  const source = useJsonFormsControl(props);
  const { handleChange } = source;
  const authored = () => authoredReferenceSchema(props.schema, props.uischema);
  const control = useAuthoredReadonly(source.control, authored);
  const enclosing = useReferencedEnclosingSchema(() => control.value, authored);
  const binding = { ...source, control };
  const root = useJsonForms();
  const pendingEdits = usePendingEdits(root);
  const appliedOptions = useControlAppliedOptions(binding);
  const t = useTranslator();
  const editable = computed(
    () => control.value.visible && control.value.enabled && !control.value.readonly,
  );
  const placeholder = computed(
    () => appliedOptions.value.placeholder ?? t.value('control.selectOption', 'Select an option'),
  );
  const dispatchProps = computed(() => {
    const { path, enabled, readonly, cells, renderers } = control.value;
    return { path, enabled, readonly, cells, renderers };
  });
  const infos = computed(() => {
    const { schema, rootSchema, uischema, path } = control.value;
    return createCombinatorRenderInfos(
      (schema.oneOf ?? []).map((branch) =>
        resolveBranchReference(branch, rootSchema, root.core?.ajv),
      ),
      rootSchema,
      'oneOf',
      uischema,
      path,
      root.uischemas ?? [],
    );
  });
  const branches = computed(() => infos.value.map(({ schema }) => schema));
  const errors = useOneOfSelectorErrors(
    props,
    () => control.value,
    () => branches.value,
  );
  const errorId = computed(() => control.value.id + '-error');
  const {
    schema: enclosingSchema,
    layout: enclosingLayout,
    containsOnlyEnclosingFields: onlyEnclosing,
    withoutEnclosingFields: withoutEnclosing,
  } = useOneOfEnclosing(
    () => enclosing.value,
    () => branches.value,
  );
  const {
    chosen,
    selected: branchIndex,
    beginRequest,
    matchesRequest,
  } = useBranchSelection(
    () => control.value,
    () => branches.value,
    onlyEnclosing,
    () => root.core?.ajv,
    () => root.core?.data,
  );
  const pending = shallowRef<BranchRequest>();
  let changing = false;
  let disposed = false;
  onScopeDispose(() => (disposed = true));
  const selectionDisabled = computed(() => !editable.value || !!pending.value);

  const selected = computed(() => (infos.value.length === 1 ? 0 : branchIndex.value));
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

  function current(request: BranchRequest) {
    return !disposed && canSelect(request.index) && matchesRequest(request);
  }

  function shouldConfirm() {
    const { data, config, uischema } = control.value;
    const schema = enclosing.value;
    const discarded = cardDiscardedData(data, schema, branches.value);
    if (
      discarded === undefined ||
      (isPlainObject(discarded) && !Object.keys(discarded as object).length)
    )
      return false;
    return needsDestructiveConfirmation(
      discarded,
      'branchChange',
      'oneOf',
      uischema.options,
      config,
      cardDiscardedData(data, schema, branches.value, true),
    );
  }

  async function requestChange(index: number | null) {
    if (disposed || changing || pending.value || !canSelect(index)) return;
    changing = true;
    try {
      const { request, settlement } = beginRequest(index, pendingEdits);
      if (settlement && !(await settlement)) return;
      if (!current(request)) return;
      if (shouldConfirm()) pending.value = snapshotBranchRequest(request);
      else commit(index);
    } finally {
      changing = false;
    }
  }

  function commit(index: number | null) {
    const { path, schema, rootSchema, data } = control.value;
    const value =
      index === null
        ? clearedBranchData(data, enclosing.value, branches.value, path, root.core?.data)
        : branchSwitchData(data, enclosing.value, rootSchema, branches.value, index);
    const changed = !isEqual(data, value);
    chosen.value = { index, path, schema, rootSchema, data: changed ? value : data };
    if (changed) handleChange(path, value);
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
  const showSelector = computed(() => showTabs.value || showDropdown.value);
  const content = computed(() => ({
    visible: control.value.visible,
    dispatchProps: dispatchProps.value,
    enclosingSchema: enclosingSchema.value,
    enclosingLayout: enclosingLayout.value,
    branch: branch.value,
    selected: selected.value,
    showTabs: showTabs.value,
    showDropdown: showDropdown.value,
  }));
  const options = computed(() =>
    labels.value.map((label, index) => ({ label, value: String(index) })),
  );
  const tabs = computed(() =>
    options.value.map((option, index) => ({
      ...option,
      branch: selected.value === index ? branch.value : undefined,
      focusable: index === (selected.value ?? 0),
    })),
  );
  const clearableSelector = computed(() => showClear.value && !selectionDisabled.value);
  const selectorA11y = computed(() => ({
    'aria-label': control.value.label || placeholder.value,
    'aria-required': control.value.required || undefined,
    'aria-invalid': !!errors.value,
  }));
  const tabA11y = computed(() => ({
    'aria-label': selectorA11y.value['aria-label'],
    'aria-invalid': selectorA11y.value['aria-invalid'],
    'aria-describedby': errors.value ? errorId.value : undefined,
  }));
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
  function updateConfirmation(open: boolean) {
    if (!open) close();
  }
  return {
    binding,
    control,
    placeholder,
    content,
    selectionDisabled,
    selected,
    showClear,
    labels,
    branch,
    clearableSelector,
    selectorA11y,
    tabA11y,
    errors,
    errorId,
    tabs,
    pending,
    requestChange,
    restoreFocus,
    close,
    confirm,
    showTabs,
    showDropdown,
    showSelector,
    options,
    value,
    confirmation,
    selectValue,
    updateConfirmation,
  };
}

function focusableCombobox(root: unknown) {
  if (!(root instanceof HTMLElement)) return;
  // Vuetify puts the combobox role on both the field and its focusable input.
  const input = root.querySelector<HTMLElement>('input[role="combobox"]');
  if (input) return input;
  return root.matches('[role="combobox"]')
    ? root
    : root.querySelector<HTMLElement>('[role="combobox"]');
}

export function useOneOfSelectorFocus() {
  const selector = useTemplateRef<ComponentPublicInstance>('selector');
  const tabs = useTemplateRef<ComponentPublicInstance>('tabs');
  const tabTriggers = useTemplateRef<ComponentPublicInstance[]>('tabTriggers');
  const selectedTab = '[role="tab"][aria-selected="true"]';
  const tabbableTab = '[role="tab"][tabindex="0"]';
  function findTab() {
    const root = tabs.value?.$el;
    if (root instanceof HTMLElement) {
      return root.querySelector<HTMLElement>(selectedTab) ?? root.querySelector(tabbableTab);
    }
    // Vuetify renders the tab list and its window as sibling roots.
    const triggers = tabTriggers.value?.map(({ $el }) => $el as unknown);
    return (
      triggers?.find((el) => el instanceof HTMLElement && el.matches(selectedTab)) ??
      triggers?.find((el) => el instanceof HTMLElement && el.matches(tabbableTab))
    );
  }
  return function restoreFocus() {
    void nextTick(() => {
      const target = focusableCombobox(selector.value?.$el) ?? findTab();
      if (target instanceof HTMLElement) target.focus();
    });
  };
}
