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

export function arrayAddButtonProps(
  translations: { addAriaLabel?: string; addTooltip?: string },
  disabled: boolean,
  nativeProps: Record<string, unknown>,
) {
  return arrayActionButtonProps(
    translations.addAriaLabel,
    translations.addTooltip,
    disabled,
    nativeProps,
  );
}

export function arrayRemoveButtonProps(
  translations: { removeAriaLabel?: string; removeTooltip?: string },
  disabled: boolean,
  nativeProps?: Record<string, unknown>,
) {
  return arrayActionButtonProps(
    translations.removeAriaLabel,
    translations.removeTooltip,
    disabled,
    nativeProps,
  );
}

function arrayActionButtonProps(
  label: string | undefined,
  title: string | undefined,
  disabled: boolean,
  nativeProps: Record<string, unknown> = {},
) {
  return {
    'aria-label': label,
    title,
    ...nativeProps,
    disabled: disabled || nativeProps.disabled === true,
  };
}
