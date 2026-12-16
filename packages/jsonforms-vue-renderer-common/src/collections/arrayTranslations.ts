import {
  arrayDefaultTranslations,
  defaultJsonFormsI18nState,
  getArrayTranslations,
} from '@jsonforms/core';
import { useJsonForms } from '@jsonforms/vue';
import { computed, type Ref } from 'vue';

export function useArrayTranslations(
  control: Readonly<Ref<{ i18nKeyPrefix: string; label: string }>>,
) {
  const form = useJsonForms(true);
  return computed(() => {
    const { i18nKeyPrefix, label } = control.value;
    const translate = form?.i18n?.translate ?? defaultJsonFormsI18nState.translate;
    return getArrayTranslations(translate, arrayDefaultTranslations, i18nKeyPrefix, label);
  });
}
