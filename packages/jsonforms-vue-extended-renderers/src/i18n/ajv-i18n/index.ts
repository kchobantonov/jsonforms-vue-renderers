import type { JsonFormsI18nState } from '@jsonforms/core';
import type { Ajv, ErrorObject, Plugin } from 'ajv';
import localize from 'ajv-i18n/localize';
import { computed, type Ref } from 'vue';
import { localize_bg } from './bg';

type I18n = Readonly<Ref<JsonFormsI18nState | undefined>>;
type AjvError = ErrorObject & { emUsed?: boolean };

export interface I18NOptions {
  i18n?: I18n;
}

function getLocalizer(locale: string) {
  return Object.prototype.hasOwnProperty.call(localize, locale)
    ? localize[locale as keyof typeof localize]
    : undefined;
}

function localizedMessage(error: ErrorObject, locale: string | undefined) {
  if (!locale) return error.message;
  const normalized = locale.replace(/_/g, '-');
  const [language = ''] = normalized.toLowerCase().split('-');
  if (language === 'bg' && error.keyword === 'required') return 'полето е задължително';

  const translator =
    language === 'bg' ? localize_bg : (getLocalizer(normalized) ?? getLocalizer(language));
  if (!translator) return error.message;

  const translated = { ...error };
  translator([translated]);
  return translated.message;
}

function withMessage(error: AjvError, message: () => string | undefined): ErrorObject {
  const translated = computed(message);
  const copy = {
    ...error,
    get message() {
      return translated.value;
    },
  };
  delete copy.emUsed;
  return copy;
}

export const unwrapErrorMessageErrors = (errors: AjvError[], i18n?: I18n): ErrorObject[] =>
  errors.flatMap((error) => {
    if (error.emUsed) return [];
    if (error.keyword === 'errorMessage' && Array.isArray(error.params.errors)) {
      const authored = error.message;
      return error.params.errors.map((original: AjvError) =>
        withMessage(original, () =>
          authored
            ? (i18n?.value?.translate?.(`error.errorMessage.${authored}`, authored, {
                error: original,
              }) ?? authored)
            : authored,
        ),
      );
    }
    return i18n ? withMessage(error, () => localizedMessage(error, i18n.value?.locale)) : error;
  });

export const ajvTranslations: Plugin<I18NOptions> = (ajv: Ajv, options?: I18NOptions): Ajv => {
  const compileFunction = ajv.compile;
  ajv.compile = Object.assign((...compileProps: Parameters<typeof compileFunction>) => {
    const validate = compileFunction.apply(ajv, compileProps);
    const localizedValidate = Object.assign((...args: Parameters<typeof validate>) => {
      const valid = validate.apply(compileFunction, args);
      Object.assign(localizedValidate, validate);
      if (!valid && validate.errors) {
        localizedValidate.errors = unwrapErrorMessageErrors(validate.errors, options?.i18n);
      }
      return valid;
    }, validate);
    return localizedValidate;
  }, compileFunction);
  return ajv;
};
