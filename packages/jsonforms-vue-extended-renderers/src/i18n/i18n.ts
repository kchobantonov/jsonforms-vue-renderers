import { createTranslator as coreTranslator, type Translator } from '@jsonforms/core';
import { normalizeLocale } from './locale';

function ownValue(source: unknown, key: string): unknown {
  if (
    source !== null &&
    typeof source === 'object' &&
    Object.prototype.hasOwnProperty.call(source, key)
  ) {
    return (source as Record<string, unknown>)[key];
  }
}

function catalogMessage(catalog: unknown, key: string): string | undefined {
  const exact = ownValue(catalog, key);
  if (typeof exact === 'string') return exact;
  const nested = key.split('.').reduce<unknown>(ownValue, catalog);
  return typeof nested === 'string' ? nested : undefined;
}

function formatMessage(message: string, values: unknown): string {
  const errorParams = ownValue(ownValue(values, 'error'), 'params');
  return message.replace(
    /\$?\{\s*([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\}/g,
    (placeholder, path: string) => {
      const keys = path.split('.');
      const value =
        keys.reduce<unknown>(ownValue, values) ?? keys.reduce<unknown>(ownValue, errorParams);
      return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
        ? String(value)
        : placeholder;
    },
  );
}

export const createTranslator = (
  locale: string,
  translations?: Record<string, unknown>,
  fallbackCatalog?: Readonly<Record<string, string>>,
): Translator => {
  const normalized = normalizeLocale(locale);
  const language = normalized.split('-')[0];
  const keys = Object.keys(translations ?? {});
  const aliases = (key: string) => [
    key,
    ...keys.filter((locale) => normalizeLocale(locale) === key),
  ];
  const locales = [
    ...new Set([locale, ...aliases(normalized), ...aliases(language), ...aliases('en')]),
  ];
  const catalogs = locales.map((language) => ownValue(translations, language));
  return coreTranslator((key, fallback, values) => {
    for (const catalog of catalogs) {
      const message = catalogMessage(catalog, key);
      if (message !== undefined) return formatMessage(message, values);
    }
    const localizedFallback = catalogMessage(fallbackCatalog, key);
    return localizedFallback === undefined ? fallback : formatMessage(localizedFallback, values);
  });
};
