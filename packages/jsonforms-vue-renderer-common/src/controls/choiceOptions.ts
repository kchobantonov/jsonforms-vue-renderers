import type { JsonSchema } from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import isEqual from 'lodash/isEqual';
import { computed, type Ref } from 'vue';

type Choice = { label: string; value: unknown };
type ChoiceTarget = { data: unknown; options?: Choice[] };

export function stringEnumSuggestions(schema: JsonSchema): string[] | undefined {
  const parts = schema.anyOf;
  if (
    !Array.isArray(parts) ||
    parts.some((part) => part?.type && part.type !== 'string') ||
    !parts.some((part) => part?.type === 'string' && part.enum === undefined) ||
    !parts.some((part) => Array.isArray(part?.enum))
  ) {
    return undefined;
  }
  return parts.flatMap((part) => part?.enum ?? []).filter((value) => typeof value === 'string');
}

/** Keep widget identifiers independent from JSON values and translated labels. */
export function useChoiceOptions(
  target: Readonly<Ref<ChoiceTarget>>,
  onChange: (value: unknown) => void,
  clearValue?: unknown,
) {
  const indexed = computed(() =>
    (target.value.options ?? []).map((choice, index) => ({
      label: choice.label,
      value: String(index),
      choiceValue: choice.value,
    })),
  );
  const selected = computed(
    () => indexed.value.find(({ choiceValue }) => isEqual(choiceValue, target.value.data))?.value,
  );
  const canClear = computed(() => {
    const { data } = target.value;
    return selected.value !== undefined || (data != null && data !== '');
  });

  const clear = () => onChange(clearValue);

  function select(value: unknown) {
    if (value === '' || value == null) {
      clear();
      return;
    }
    const choice = indexed.value.find((choice) => choice.value === value);
    if (choice) onChange(choice.choiceValue);
  }

  return { indexed, selected, select, canClear, clear };
}

/** Filter by the translated label and share the published empty-state key. */
export function useChoiceSearch() {
  const form = useJsonForms(true);
  const translate = useTranslator(true);
  const locale = computed(() => {
    try {
      return Intl.getCanonicalLocales(form?.i18n?.locale)[0];
    } catch {
      return undefined;
    }
  });
  const fallback = 'No matching choices';
  const empty = computed(() => translate?.value('enum.noMatches', fallback) ?? fallback);

  function matches(label: string | undefined, query: string) {
    return (label ?? '')
      .toLocaleLowerCase(locale.value)
      .includes(query.toLocaleLowerCase(locale.value));
  }

  return { empty, matches };
}

function optionRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : undefined;
}

export function resolveChoiceOrientation(
  options: unknown,
  radioConfig?: unknown,
): 'horizontal' | 'vertical' {
  const local = optionRecord(options)?.vertical;
  if (typeof local === 'boolean') return local ? 'vertical' : 'horizontal';
  const extended = optionRecord(optionRecord(radioConfig)?.jsonformsExtended);
  const defaultVertical = optionRecord(extended?.radio)?.vertical;
  return defaultVertical === true ? 'vertical' : 'horizontal';
}
