import { isControl, isDescriptionHidden, type JsonSchema } from '@jsonforms/core';
import { useJsonForms, useTranslator, type useJsonFormsControl } from '@jsonforms/vue';
import { computed, inject, nextTick, ref, watch, type ComputedRef, type Ref } from 'vue';
import {
  createMixedRenderInfos,
  mixedTreeDetail,
  MixedTreeNavigationContextSymbol,
  toMixedTreeNodeId,
  useMixedFrame,
  useMixedTree,
} from './mixed';
import { useMixedSelection } from './mixedSelection';
import { usePendingEdits } from '../interaction/pendingEdits';
import { authoredReferenceSchema } from '../objects/schemaConjunction';
import { useAuthoredReadonly } from '../controls/useAuthoredReadonly';

export interface MixedTypeSelectProps {
  id: string;
  label: string;
  accessibleLabel?: string;
  value: string;
  items: Array<{ value: string; label: string }>;
  required?: boolean;
  hideRequiredAsterisk?: boolean;
  describedBy?: string;
  clearable?: boolean;
  disabled?: boolean;
  invalid?: boolean;
}

export interface MixedTypeSelectEvents {
  change: [value: string];
  focus: [];
  blur: [];
}

type MixedControlBinding = ReturnType<typeof useJsonFormsControl>;

interface MixedControlOptions extends Pick<MixedControlBinding, 'control' | 'handleChange'> {
  schema: () => JsonSchema;
  computedLabel: ComputedRef<string>;
  clearable: () => boolean;
  restrict: () => boolean;
  appliedOptions?: ComputedRef<{
    hideRequiredAsterisk?: boolean;
    showUnfocusedDescription?: boolean;
  }>;
  mixedRoot: Readonly<Ref<HTMLElement | null>>;
}

export function useMixedControl(options: MixedControlOptions) {
  const { computedLabel, handleChange, mixedRoot } = options;
  const jsonforms = useJsonForms();
  const t = useTranslator();
  const authoredReference = computed(() =>
    authoredReferenceSchema(options.schema(), options.control.value.uischema),
  );
  const control = useAuthoredReadonly(options.control, () => authoredReference.value);
  const navigation = inject(MixedTreeNavigationContextSymbol, undefined);
  const hasFocus = ref(false);
  watch(
    mixedRoot,
    (root, _, onCleanup) => {
      if (!root) {
        hasFocus.value = false;
        return;
      }
      const updateFocus = () => {
        if (mixedRoot.value === root) hasFocus.value = root.matches(':focus-within');
      };
      const blur = () => void nextTick(updateFocus);
      root.addEventListener('focusin', updateFocus);
      root.addEventListener('focusout', blur);
      updateFocus();
      onCleanup(() => {
        root.removeEventListener('focusin', updateFocus);
        root.removeEventListener('focusout', blur);
      });
    },
    { flush: 'post' },
  );

  function focusSelector() {
    void nextTick(() => {
      mixedRoot.value
        ?.querySelector<HTMLElement>('[data-mixed-type-select] :is(input, button)[role="combobox"]')
        ?.focus();
    });
  }

  const { collapsible, expanded, openForTypeChange } = useMixedFrame(control);

  const mixedRenderInfos = computed(() =>
    createMixedRenderInfos(
      options.schema(),
      control.value.schema,
      control.value.rootSchema,
      control.value.uischema,
      control.value.path,
      jsonforms.uischemas ?? [],
      navigation?.selectedDetailPath?.() === control.value.path
        ? navigation?.selectedDetailRegistryTarget?.()
        : undefined,
    ),
  );

  const {
    valueType,
    selected,
    canClear,
    needsConfirmation,
    selectType,
    confirmTypeChange,
    cancelTypeChange,
  } = useMixedSelection({
    control,
    branches: mixedRenderInfos,
    clearable: options.clearable,
    formData: () => jsonforms.core?.data,
    handleChange,
    pendingEdits: usePendingEdits(jsonforms),
    onChange: (type) => {
      activeNodeId.value = toMixedTreeNodeId(control.value.path);
      if (type === null) {
        focusSelector();
      } else if (type === 'object' || type === 'array') {
        openForTypeChange();
      }
    },
  });

  const selectValue = computed(() => selected.value?.label ?? '');
  const mixedTypeOptions = computed(() =>
    mixedRenderInfos.value.map((info) => ({
      value: info.label,
      label: t.value(info.label, info.label),
    })),
  );
  const schema = computed(() => selected.value?.schema);
  const resolvedSchema = computed(() => selected.value?.resolvedSchema);
  const uischema = computed(() => selected.value?.uischema);
  const isComplexSelected = computed(
    () => resolvedSchema.value?.type === 'array' || resolvedSchema.value?.type === 'object',
  );
  const hideDispatch = computed(
    () => resolvedSchema.value?.type === 'null' && control.value.data === null,
  );
  const tree = useMixedTree({
    control,
    computedLabel,
    resolvedSchema,
    authoredReference,
    valueType,
    handleChange,
    restrict: options.restrict,
    validator: () => jsonforms.core?.ajv,
    translate: () => t.value,
  });
  const { activeNodeId, isNestedComplexType, isSelectedTreeDetail, selectedNode, showTreeView } =
    tree;
  const detail = computed(() => mixedTreeDetail(selectedNode.value, selected.value));
  const showSelectedStructure = computed(
    () => isSelectedTreeDetail.value && isComplexSelected.value,
  );
  const showStructuredPanel = computed(
    () =>
      showTreeView.value ||
      (isComplexSelected.value &&
        !!schema.value &&
        !!uischema.value &&
        !isNestedComplexType.value &&
        !showSelectedStructure.value),
  );
  const showPrimitiveInline = computed(
    () =>
      !!schema.value &&
      !!uischema.value &&
      !hideDispatch.value &&
      !showTreeView.value &&
      !isNestedComplexType.value &&
      !isComplexSelected.value,
  );
  const displayLabel = computed(() =>
    (control.value.label ?? computedLabel.value.replace(/ \*$/, '')).trim(),
  );
  const primitiveBranch = computed(() => {
    if (!showPrimitiveInline.value) return undefined;
    const branch = selected.value;
    if (!branch || !isControl(branch.uischema)) return branch;
    const ui = branch.uischema;
    return {
      ...branch,
      uischema: {
        ...ui,
        label: ui.label ?? (displayLabel.value || undefined),
        options: { ...ui.options, hideLabel: true, hideControlFeedback: true },
      },
    };
  });
  const showStandaloneBranch = computed(
    () =>
      !isNestedComplexType.value &&
      !showPrimitiveInline.value &&
      !!selected.value &&
      !hideDispatch.value,
  );
  const structuredBranch = computed(() => {
    const branch = selected.value;
    if (!branch) return undefined;
    const { renderers, cells, enabled, readonly } = control.value;
    return {
      schema: branch.schema,
      uischema: branch.uischema,
      path: branch.path,
      renderers,
      cells,
      enabled,
      readonly,
    };
  });
  const standaloneBranch = computed(() =>
    showStandaloneBranch.value ? structuredBranch.value : undefined,
  );
  const selectorFeedback = computed(() => {
    const { errors, description, visible } = control.value;
    return {
      errors,
      description: isDescriptionHidden(
        visible,
        description,
        hasFocus.value,
        options.appliedOptions?.value.showUnfocusedDescription === true,
      )
        ? undefined
        : description,
    };
  });
  const selectorAccessibility = computed(() => ({
    label: displayLabel.value,
    accessibleLabel: displayLabel.value || t.value('mixed.typeLabel', 'Value type'),
    required: control.value.required,
    hideRequiredAsterisk: !!options.appliedOptions?.value.hideRequiredAsterisk,
  }));
  const selectorPresentation = computed(() => ({
    ...selectorAccessibility.value,
    ...selectorFeedback.value,
  }));

  return {
    ...tree,
    control,
    collapsible,
    expanded,
    canClear,
    focusSelector,
    needsConfirmation,
    confirmTypeChange,
    cancelTypeChange,
    selectValue,
    selected,
    mixedTypeOptions,
    schema,
    uischema,
    detail,
    primitiveBranch,
    structuredBranch,
    standaloneBranch,
    showSelectedStructure,
    showStandaloneBranch,
    selectorFeedback,
    showStructuredPanel,
    selectorAccessibility,
    selectorPresentation,
    handleSelectChange: (value: string | null) => selectType(value || null),
  };
}
