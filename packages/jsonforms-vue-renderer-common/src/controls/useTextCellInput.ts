import { computed, mergeProps, type Ref } from 'vue';
import type { JsonSchema } from '@jsonforms/core';
import { useTranslator } from '@jsonforms/vue';
import { useCellFeedbackDescription } from '../collections/useCellFeedbackDescription';
import { stringEditorSuggestions } from './choiceOptions';
import { useMaskFormat } from './maskFormat';
import { useTextInput } from './textInput';

type TextCellBinding = {
  cell: Parameters<typeof useTextInput>[0] &
    NonNullable<Parameters<typeof useMaskFormat>[1]> &
    Readonly<Ref<{ errors?: string; schema: JsonSchema; rootSchema: JsonSchema }>>;
  appliedOptions: Parameters<typeof useTextInput>[1] &
    Parameters<typeof useMaskFormat>[0] &
    Readonly<Ref<{ format?: string; suggestion?: unknown; placeholder?: string }>>;
  flushTextChange: Parameters<typeof useTextInput>[2];
  onChange: Parameters<typeof useTextInput>[3];
  pendingValue: Parameters<typeof useTextInput>[5];
};

export function useTextCellInput(binding: TextCellBinding) {
  const { cell, appliedOptions, flushTextChange, onChange, pendingValue } = binding;
  const password = computed(
    () => cell.value.schema.format === 'password' || appliedOptions.value.format === 'password',
  );
  const authoredMask = useMaskFormat(appliedOptions, cell);
  const mask = computed(() => (password.value ? undefined : authoredMask.value));
  const input = useTextInput(cell, appliedOptions, flushTextChange, onChange, mask, pendingValue);
  const translate = useTranslator();
  const errors = computed(() => {
    const { errors } = cell.value;
    if (!mask.value?.invalid) return errors;
    const invalidMask = translate.value('mask.invalidToken', 'Invalid mask token pattern.');
    return [errors, invalidMask].filter(Boolean).join('\n');
  });
  const { errorId, feedbackProps } = useCellFeedbackDescription(
    computed(() => ({ errors: errors.value })),
  );
  const placeholder = computed(() => appliedOptions.value.placeholder ?? mask.value?.placeholder);
  const suggestions = computed(() => {
    if (password.value || mask.value || cell.value.readonly) return undefined;
    const { schema, rootSchema } = cell.value;
    return stringEditorSuggestions(schema, rootSchema, appliedOptions.value.suggestion);
  });

  function fieldProps(nativeProps: Record<string, unknown>) {
    return mergeProps(
      input.events,
      nativeProps,
      password.value ? { type: 'password' } : {},
      feedbackProps(nativeProps),
    );
  }

  return { ...input, suggestions, fieldProps, errorId, errors, placeholder };
}
