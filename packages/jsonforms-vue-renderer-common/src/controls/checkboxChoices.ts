import {
  and,
  hasOption,
  hasType,
  isControl,
  not,
  optionIs,
  or,
  rankWith,
  Resolve,
  type JsonSchema,
  type Tester,
  type UISchemaElement,
} from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import isEqual from 'lodash/isEqual';
import { computed, hasInjectionContext, type Ref } from 'vue';
import { containsTransitionGuard } from '../collections/containsRemoval';
import { arrayItemConstraints } from '../collections/arrayItemConstraints';
import { authoredReferenceSchema } from '../objects/schemaConjunction';
import { resolveChoiceOrientation } from './choiceOptions';
import { isReadonlyInputDisabled } from './controlOptions';
import { readonlyActivationListeners } from './readonlyActivation';

function isChoiceCollection(schema: JsonSchema | undefined): schema is JsonSchema {
  return !!schema && hasType(schema, 'array') && !Array.isArray(schema.items);
}

function arrayChoiceSchemaMatches(
  requiresUniqueItems: boolean,
  matchesItems: (schema: JsonSchema) => boolean,
): Tester {
  return (ui, schema, context) => {
    if (!isControl(ui) || !ui.scope) return false;
    const root = context?.rootSchema ?? schema;
    const array = Resolve.schema(schema, ui.scope, root);
    if (!isChoiceCollection(array)) return false;
    if (requiresUniqueItems && array.uniqueItems !== true) return false;
    const items = Resolve.schema(array, 'items', root);
    return !!items && matchesItems(items);
  };
}

const isFiniteChoiceArray = arrayChoiceSchemaMatches(true, (schema) =>
  schema.oneOf
    ? schema.oneOf.length > 0 &&
      schema.oneOf.every((branch) => branch && typeof branch === 'object' && 'const' in branch)
    : hasType(schema, 'string') &&
      !!schema.enum?.length &&
      schema.enum.every((value) => typeof value === 'string'),
);

const hasExplicitArrayTable = or(
  optionIs('table', true),
  optionIs('format', 'table'),
  hasOption('cells'),
);

export const isMultiSelectChoiceArray = and(
  isFiniteChoiceArray,
  or(optionIs('variant', 'multi-select'), optionIs('format', 'multiselect')),
);

export const isChipsChoiceArray = and(
  optionIs('variant', 'chips'),
  arrayChoiceSchemaMatches(false, (schema) =>
    schema.oneOf
      ? schema.oneOf.length > 0 && schema.oneOf.every((branch) => typeof branch?.const === 'string')
      : schema.enum
        ? schema.enum.length > 0 && schema.enum.every((value) => typeof value === 'string')
        : schema.type === 'string',
  ),
);

export const isCheckboxChoiceGroup = and(
  isFiniteChoiceArray,
  not(hasExplicitArrayTable),
  not(or(isMultiSelectChoiceArray, isChipsChoiceArray)),
);

export const checkboxChoiceTester = rankWith(6, isCheckboxChoiceGroup);
export const multiSelectChoiceTester = rankWith(10, isMultiSelectChoiceArray);
export const chipsChoiceTester = rankWith(11, isChipsChoiceArray);

export type ArrayChoiceTarget = {
  data: unknown;
  enabled: boolean;
  readonly: boolean;
  config?: { separateReadonlyFromDisabled?: boolean };
  label: string;
  errors: string;
  schema: JsonSchema;
  rootSchema?: JsonSchema;
  uischema: UISchemaElement;
  options?: { label: string; value: unknown }[];
};

type ArrayChoiceOptions = Readonly<Ref<{ restrict?: boolean; clearable?: boolean }>>;

function withoutIndex(values: unknown[], index: number) {
  return [...values.slice(0, index), ...values.slice(index + 1)];
}

export function useArrayChoiceModel(
  target: Readonly<Ref<ArrayChoiceTarget>>,
  options: ArrayChoiceOptions,
  onChange: (values: unknown[]) => void,
  dispatchSchema?: () => JsonSchema | undefined,
) {
  const values = computed<unknown[]>(() =>
    Array.isArray(target.value.data) ? target.value.data : [],
  );
  const disabled = computed(() => !target.value.enabled || target.value.readonly);
  const form = hasInjectionContext() ? useJsonForms(true) : undefined;
  const constraintSchema = computed(() => {
    const authored = dispatchSchema?.();
    const { schema, uischema } = target.value;
    return (authored && authoredReferenceSchema(authored, uischema)) ?? schema;
  });
  const bounds = computed(() =>
    arrayItemConstraints(
      constraintSchema.value,
      target.value.rootSchema,
      form?.core?.ajv,
      target.value.schema,
    ),
  );
  const containsGuard = computed(() =>
    options.value.restrict === false
      ? undefined
      : containsTransitionGuard(form?.core?.ajv, constraintSchema.value, target.value.rootSchema),
  );

  function canResize(size: number) {
    if (disabled.value) return false;
    if (options.value.restrict === false) return true;
    const { minItems, maxItems } = bounds.value;
    const current = values.value.length;
    if (size < current) return size >= minItems;
    if (size > current) return size <= maxItems;
    return true;
  }

  function preservesMatches(next: unknown[]) {
    return containsGuard.value?.(values.value, next) ?? true;
  }

  function canRemoveAt(index: number) {
    return (
      index >= 0 &&
      index < values.value.length &&
      canResize(values.value.length - 1) &&
      preservesMatches(withoutIndex(values.value, index))
    );
  }

  const canClear = computed(
    () =>
      options.value.clearable !== false &&
      values.value.length > 0 &&
      canResize(0) &&
      preservesMatches([]),
  );
  function clear() {
    if (canClear.value) onChange([]);
  }

  return { values, disabled, canResize, canRemoveAt, preservesMatches, canClear, clear };
}

export function useCheckboxChoices(
  target: Readonly<Ref<ArrayChoiceTarget>>,
  appliedOptions: ArrayChoiceOptions,
  onChange: (values: unknown[]) => void,
  dispatchSchema?: () => JsonSchema | undefined,
) {
  const { values, canResize, canRemoveAt, canClear, clear } = useArrayChoiceModel(
    target,
    appliedOptions,
    onChange,
    dispatchSchema,
  );
  const orientation = computed(() => resolveChoiceOrientation(target.value.uischema.options));
  const inspectReadonly = computed(
    () => target.value.readonly && !isReadonlyInputDisabled(target.value),
  );
  const groupAttrs = computed(() => ({
    role: 'group',
    'aria-label': target.value.label,
    'aria-invalid': !!target.value.errors,
    'aria-orientation': orientation.value,
    ...readonlyActivationListeners(inspectReadonly.value),
    style: {
      display: 'flex',
      flexDirection: orientation.value === 'vertical' ? ('column' as const) : ('row' as const),
      flexWrap: 'wrap' as const,
      gap: '0.5rem',
    },
  }));

  const options = computed(() =>
    (target.value.options ?? []).map((choice) => {
      const index = values.value.findIndex((value) => isEqual(value, choice.value));
      const checked = index >= 0;
      return {
        ...choice,
        checked,
        disabled:
          !inspectReadonly.value &&
          (checked ? !canRemoveAt(index) : !canResize(values.value.length + 1)),
      };
    }),
  );

  function toggle(value: unknown, checked: boolean) {
    const current = values.value;
    const index = current.findIndex((existing) => isEqual(value, existing));
    const present = index >= 0;
    if (checked === present) return;
    if (checked) {
      if (
        canResize(current.length + 1) &&
        options.value.some((choice) => isEqual(choice.value, value))
      )
        onChange([...current, value]);
    } else if (canRemoveAt(index)) {
      onChange(withoutIndex(current, index));
    }
  }

  const canRemoveImported = computed(() => values.value.some((_, index) => canRemoveAt(index)));
  function removeImported(index: number, value: unknown) {
    const current = values.value;
    if (!canRemoveAt(index)) return;
    if (
      !isEqual(current[index], value) ||
      options.value.some((option) => isEqual(option.value, value))
    )
      return;
    onChange([...current.slice(0, index), ...current.slice(index + 1)]);
  }

  return {
    groupAttrs,
    inspectReadonly,
    options,
    toggle,
    canRemoveImported,
    canRemoveAt,
    removeImported,
    canClear,
    clear,
  };
}

type SelectItem = { id: string; label: string; value: unknown };

export function useMultiSelectChoices(
  target: Readonly<Ref<ArrayChoiceTarget>>,
  appliedOptions: ArrayChoiceOptions,
  onChange: (values: unknown[]) => void,
  dispatchSchema?: () => JsonSchema | undefined,
) {
  const { values, disabled, canResize, canRemoveAt, preservesMatches, canClear, clear } =
    useArrayChoiceModel(target, appliedOptions, onChange, dispatchSchema);
  const choices = computed<SelectItem[]>(() =>
    (target.value.options ?? []).map((choice, index) => ({ ...choice, id: `choice-${index}` })),
  );

  // Each imported occurrence must keep its own widget identifier, including
  // repeated choices and values absent from the current schema.
  const selectedItems = computed(() => {
    const matched = new Set<string>();
    const counts = new Map<string, number>();
    return values.value.map((value) => {
      const choice = choices.value.find((item) => isEqual(item.value, value));
      if (choice && !matched.has(choice.id)) {
        matched.add(choice.id);
        return { ...choice, value };
      }
      const serialized = JSON.stringify(value) ?? String(value);
      const occurrence = counts.get(serialized) ?? 0;
      counts.set(serialized, occurrence + 1);
      return {
        id: `occurrence-${occurrence}-${serialized}`,
        label: choice?.label ?? displayImported(value),
        value,
      };
    });
  });
  const selected = computed(() => selectedItems.value.map(({ id }) => id));
  const selectedText = computed(() => selectedItems.value.map(({ label }) => label).join(', '));
  function canRemoveItem(id: string) {
    return canRemoveAt(selected.value.indexOf(id));
  }
  const canRemove = computed(() => selected.value.some(canRemoveItem));
  const options = computed(() => {
    const current = new Set(selected.value);
    return [
      ...choices.value,
      ...selectedItems.value.filter(({ id }) => id.startsWith('occurrence-')),
    ].map(({ id, label, value }) => ({
      value: id,
      label,
      disabled: current.has(id)
        ? !canRemoveItem(id)
        : !canResize(values.value.length + 1) || values.value.some((old) => isEqual(old, value)),
    }));
  });

  function update(ids: unknown) {
    if (!Array.isArray(ids)) return;
    const requested = new Set<unknown>(ids);
    const next = selectedItems.value
      .filter(({ id }) => requested.has(id))
      .map(({ value }) => value);
    const removed = next.length < selected.value.length;
    const current = new Set(selected.value);
    for (const id of requested) {
      if (typeof id !== 'string') return;
      if (current.has(id)) continue;
      const choice = choices.value.find((item) => item.id === id);
      if (!choice) return;
      if (!next.some((value) => isEqual(value, choice.value))) next.push(choice.value);
    }
    commitSelection(next, removed);
  }

  function commitSelection(next: unknown[], removed: boolean) {
    if (!canResize(next.length) || isEqual(next, values.value)) return;
    if (!removed || preservesMatches(next)) onChange(next);
  }

  function remove(id: string) {
    if (canRemoveItem(id)) update(selected.value.filter((current) => current !== id));
  }

  return {
    selectedItems,
    selected,
    selectedText,
    options,
    disabled,
    canClear,
    canRemove,
    canRemoveItem,
    update,
    remove,
    clear,
  };
}

export function displayImported(value: unknown) {
  return typeof value === 'string' ? value : (JSON.stringify(value) ?? String(value));
}
