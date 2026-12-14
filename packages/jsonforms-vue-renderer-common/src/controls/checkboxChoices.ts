import {
  and,
  hasOption,
  hasType,
  not,
  optionIs,
  or,
  schemaMatches,
  schemaSubPathMatches,
  uiTypeIs,
  type UISchemaElement,
} from '@jsonforms/core';
import isEqual from 'lodash/isEqual';
import { computed, type Ref } from 'vue';
import { resolveChoiceOrientation } from './choiceOptions';

const isFiniteChoiceArray = and(
  uiTypeIs('Control'),
  schemaMatches(
    (schema) =>
      hasType(schema, 'array') && schema.uniqueItems === true && !Array.isArray(schema.items),
  ),
  schemaSubPathMatches('items', (schema) =>
    schema.oneOf
      ? schema.oneOf.length > 0 &&
        schema.oneOf.every((branch) => branch && typeof branch === 'object' && 'const' in branch)
      : hasType(schema, 'string') &&
        !!schema.enum?.length &&
        schema.enum.every((value) => typeof value === 'string'),
  ),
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
  uiTypeIs('Control'),
  optionIs('variant', 'chips'),
  schemaMatches((schema) => hasType(schema, 'array') && !Array.isArray(schema.items)),
  schemaSubPathMatches('items', (schema) =>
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

export type ArrayChoiceTarget = {
  data: unknown;
  enabled: boolean;
  readonly: boolean;
  label: string;
  errors: string;
  schema: { minItems?: number; maxItems?: number };
  uischema: UISchemaElement;
  options?: { label: string; value: unknown }[];
};

type ArrayChoiceOptions = Readonly<Ref<{ restrict?: boolean; clearable?: boolean }>>;

export function useArrayChoiceModel(
  target: Readonly<Ref<ArrayChoiceTarget>>,
  options: ArrayChoiceOptions,
  onChange: (values: unknown[]) => void,
) {
  const values = computed<unknown[]>(() =>
    Array.isArray(target.value.data) ? target.value.data : [],
  );
  const disabled = computed(() => !target.value.enabled || target.value.readonly);

  function canResize(size: number) {
    if (disabled.value) return false;
    if (options.value.restrict === false) return true;
    const { minItems = 0, maxItems = Infinity } = target.value.schema;
    const current = values.value.length;
    if (size < current) return size >= minItems;
    if (size > current) return size <= maxItems;
    return true;
  }

  const canClear = computed(
    () => options.value.clearable !== false && values.value.length > 0 && canResize(0),
  );
  function clear() {
    if (canClear.value) onChange([]);
  }

  return { values, disabled, canResize, canClear, clear };
}

export function useCheckboxChoices(
  target: Readonly<Ref<ArrayChoiceTarget>>,
  appliedOptions: ArrayChoiceOptions,
  onChange: (values: unknown[]) => void,
) {
  const { values, canResize, canClear, clear } = useArrayChoiceModel(
    target,
    appliedOptions,
    onChange,
  );
  const orientation = computed(() => resolveChoiceOrientation(target.value.uischema.options));
  const groupAttrs = computed(() => ({
    role: 'group',
    'aria-label': target.value.label,
    'aria-invalid': !!target.value.errors,
    'aria-orientation': orientation.value,
    style: {
      display: 'flex',
      flexDirection: orientation.value === 'vertical' ? ('column' as const) : ('row' as const),
      flexWrap: 'wrap' as const,
      gap: '0.5rem',
    },
  }));

  function canToggle(checked: boolean) {
    return canResize(values.value.length + (checked ? -1 : 1));
  }

  const options = computed(() =>
    (target.value.options ?? []).map((choice) => {
      const checked = values.value.some((value) => isEqual(value, choice.value));
      return { ...choice, checked, disabled: !canToggle(checked) };
    }),
  );

  function toggle(value: unknown, checked: boolean) {
    const current = values.value;
    const index = current.findIndex((existing) => isEqual(value, existing));
    const present = index >= 0;
    if (checked === present || !canToggle(present)) return;
    if (checked) {
      if (options.value.some((choice) => isEqual(choice.value, value)))
        onChange([...current, value]);
    } else {
      onChange([...current.slice(0, index), ...current.slice(index + 1)]);
    }
  }

  const canRemoveImported = computed(() => canToggle(true));
  function removeImported(index: number, value: unknown) {
    const current = values.value;
    if (!canRemoveImported.value || index < 0 || index >= current.length) return;
    if (
      !isEqual(current[index], value) ||
      options.value.some((option) => isEqual(option.value, value))
    )
      return;
    onChange([...current.slice(0, index), ...current.slice(index + 1)]);
  }

  return { groupAttrs, options, toggle, canRemoveImported, removeImported, canClear, clear };
}

type SelectItem = { id: string; label: string; value: unknown };

export function useMultiSelectChoices(
  target: Readonly<Ref<ArrayChoiceTarget>>,
  appliedOptions: ArrayChoiceOptions,
  onChange: (values: unknown[]) => void,
) {
  const { values, disabled, canResize, canClear, clear } = useArrayChoiceModel(
    target,
    appliedOptions,
    onChange,
  );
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
  const canRemove = computed(() => canResize(values.value.length - 1));
  const options = computed(() => {
    const current = new Set(selected.value);
    return [
      ...choices.value,
      ...selectedItems.value.filter(({ id }) => id.startsWith('occurrence-')),
    ].map(({ id, label, value }) => ({
      value: id,
      label,
      disabled: current.has(id)
        ? !canRemove.value
        : !canResize(values.value.length + 1) || values.value.some((old) => isEqual(old, value)),
    }));
  });

  function update(ids: unknown) {
    if (!Array.isArray(ids)) return;
    const requested = new Set<unknown>(ids);
    const next = selectedItems.value
      .filter(({ id }) => requested.has(id))
      .map(({ value }) => value);
    const current = new Set(selected.value);
    for (const id of requested) {
      if (typeof id !== 'string') return;
      if (current.has(id)) continue;
      const choice = choices.value.find((item) => item.id === id);
      if (!choice) return;
      if (!next.some((value) => isEqual(value, choice.value))) next.push(choice.value);
    }
    if (canResize(next.length) && !isEqual(next, values.value)) onChange(next);
  }

  function remove(id: string) {
    if (canRemove.value) update(selected.value.filter((current) => current !== id));
  }

  return { selectedItems, selected, options, disabled, canClear, canRemove, update, remove, clear };
}

export function displayImported(value: unknown) {
  return typeof value === 'string' ? value : (JSON.stringify(value) ?? String(value));
}
