import {
  and,
  isStringControl,
  rankWith,
  Resolve,
  schemaMatches,
  uiTypeIs,
  type JsonSchema,
  type RankedTester,
} from '@jsonforms/core';
import { useJsonForms, useTranslator } from '@jsonforms/vue';
import isEqual from 'lodash/isEqual';
import { computed, useId, type Ref } from 'vue';
import { isReadonlyInputDisabled } from './controlOptions';
import { readonlyActivationListeners } from './readonlyActivation';

type Choice = { label: string; value: unknown };
type ChoiceTarget = { data: unknown; options?: Choice[] };

const radioKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];

export function choicePermissions(
  control: Parameters<typeof isReadonlyInputDisabled>[0],
  ...nativeProps: Record<string, unknown>[]
) {
  const disabled =
    isReadonlyInputDisabled(control) || nativeProps.some((props) => props.disabled === true);
  const readonly = control.readonly || nativeProps.some((props) => props.readonly === true);
  return { disabled, readonly, editable: !disabled && !readonly };
}

export function radioChoiceProps(
  control: Parameters<typeof isReadonlyInputDisabled>[0] & { required?: boolean },
  frameworkProps: Record<string, unknown>,
) {
  const { disabled, readonly } = choicePermissions(control, frameworkProps);
  const inspect = readonly && !disabled;
  return {
    ...frameworkProps,
    disabled,
    'aria-required': control.required || undefined,
    'aria-readonly': inspect || undefined,
    ...readonlyActivationListeners(inspect, radioKeys),
  };
}

export function isRadioChoiceEditable(props: ReturnType<typeof radioChoiceProps>) {
  return !props.disabled && !props['aria-readonly'];
}

export function useRadioFeedback(
  presentation: Readonly<Ref<{ errors?: string; persistentHint?: boolean; description?: string }>>,
  focus: () => void,
  blur: () => void,
) {
  const id = `jsonforms-radio-feedback-${useId()}`;
  const invalid = computed(() => !!presentation.value.errors);
  const described = computed(
    () => invalid.value || (presentation.value.persistentHint && !!presentation.value.description),
  );
  function describe(authored: unknown) {
    const ids = new Set(typeof authored === 'string' ? authored.match(/\S+/g) : []);
    if (described.value) ids.add(id);
    return Array.from(ids).join(' ') || undefined;
  }
  function onFocusout(event: FocusEvent) {
    if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) blur();
  }
  return { id, invalid, describe, focusEvents: { onFocusin: focus, onFocusout } };
}

function isStringAlternative(branch: JsonSchema | undefined): branch is JsonSchema {
  if (!branch || typeof branch !== 'object' || branch.$ref !== undefined) return false;
  if (branch.enum === undefined) return branch.type === 'string';
  return (
    (branch.type === undefined || branch.type === 'string') &&
    Array.isArray(branch.enum) &&
    branch.enum.every((value) => typeof value === 'string')
  );
}

export function stringEnumSuggestions(
  schema: JsonSchema,
  rootSchema: JsonSchema = schema,
): string[] | undefined {
  if (!Array.isArray(schema.anyOf)) return undefined;
  const branches = schema.anyOf.map((branch) =>
    branch?.$ref === undefined ? branch : Resolve.schema(branch, '#', rootSchema),
  );
  if (!branches.every(isStringAlternative)) return undefined;
  if (!branches.some((branch) => branch.enum === undefined && branch.const === undefined))
    return undefined;
  const suggestions = new Set<string>(branches.flatMap((branch) => branch.enum ?? []));
  return suggestions.size ? [...suggestions] : undefined;
}

const hasStringEnumSuggestions = schemaMatches(
  (schema, rootSchema) => stringEnumSuggestions(schema, rootSchema) !== undefined,
);

export const stringEnumSuggestionsTester = rankWith(
  5,
  and(uiTypeIs('Control'), hasStringEnumSuggestions),
);

export const textCellTester: RankedTester = (...args) => {
  if (hasStringEnumSuggestions(...args)) return 5;
  return isStringControl(...args) ? 1 : -1;
};

export function stringEditorSuggestions(
  schema: JsonSchema,
  rootSchema: JsonSchema,
  authored: unknown,
) {
  return Array.isArray(authored) &&
    authored.every((value): value is string => typeof value === 'string')
    ? authored
    : stringEnumSuggestions(schema, rootSchema);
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
  const current = computed(() =>
    indexed.value.find(({ choiceValue }) => isEqual(choiceValue, target.value.data)),
  );
  const selected = computed(() => current.value?.value);
  const selectedText = computed(() => {
    const { data } = target.value;
    return current.value?.label ?? (typeof data === 'string' ? data : (JSON.stringify(data) ?? ''));
  });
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

  return { indexed, selected, selectedText, select, canClear, clear };
}

export function useDropdownChoice(
  target: Readonly<Ref<ChoiceTarget & Parameters<typeof choicePermissions>[0]>>,
  nativeProps: () => Record<string, unknown>[],
  onChange: (value: unknown) => void,
  clearValue?: unknown,
) {
  const permission = computed(() => choicePermissions(target.value, ...nativeProps()));
  const choice = useChoiceOptions(
    target,
    (value) => {
      if (permission.value.editable) onChange(value);
    },
    clearValue,
  );
  return { choice, permission };
}

export function useRadioChoice(
  target: Readonly<
    Ref<
      ChoiceTarget &
        Parameters<typeof choicePermissions>[0] & {
          uischema: { options?: unknown };
          config?: unknown;
          required?: boolean;
        }
    >
  >,
  nativeOptions: () => Record<string, unknown>,
  onChange: (value: unknown) => void,
) {
  const native = computed(() => radioChoiceProps(target.value, nativeOptions()));
  const editable = computed(() => isRadioChoiceEditable(native.value));
  const choice = useChoiceOptions(target, (value) => {
    if (editable.value) onChange(value);
  });
  const orientation = computed(() =>
    resolveChoiceOrientation(target.value.uischema.options, target.value.config),
  );
  return { native, editable, choice, orientation };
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
