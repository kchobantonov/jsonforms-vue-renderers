import { defaultTranslator } from '@jsonforms/core';
import { useTranslator } from '@jsonforms/vue';
import { computed, ref, watch } from 'vue';

export function useCellErrorFeedback(props: { errors?: string; errorCount?: number }) {
  const translator = useTranslator(true);
  const t = computed(() => translator?.value ?? defaultTranslator);
  const hasErrors = computed(() => !!props.errors?.trim());
  const usesPopover = computed(() => props.errorCount !== undefined);
  const multiple = computed(() => (props.errorCount ?? 0) > 1);
  const expanded = ref(false);
  watch([hasErrors, usesPopover], () => (expanded.value = false));
  const summary = computed(() => {
    const count = props.errorCount;
    return t
      .value('validation.cellErrorsCount', '{count} validation errors', { count })
      .replace('{count}', String(count));
  });
  const label = computed(() =>
    multiple.value
      ? summary.value
      : t
          .value('validation.cellError', 'Validation error: {message}', {
            message: props.errors,
          })
          .replace('{message}', () => props.errors ?? ''),
  );
  return { hasErrors, usesPopover, multiple, expanded, summary, label };
}
