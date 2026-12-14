import { useJsonForms } from '@jsonforms/vue';
import { computed } from 'vue';

export function useMonacoMessages(label: () => string | undefined) {
  const form = useJsonForms(true);
  const translate = (key: string, fallback: string) =>
    form?.i18n?.translate?.(key, fallback) ?? fallback;
  return computed(() => ({
    label: label()?.trim() || translate('editor.ariaLabel', 'Code editor'),
    maximize: translate('editor.maximize', 'Maximize code editor'),
    restore: translate('editor.restore', 'Restore code editor'),
    loadError: translate('editor.loadError', 'Code editor could not be loaded.'),
    runtimeError: translate(
      'editor.runtimeError',
      'The code editor could not complete an operation.',
    ),
  }));
}
