export function addSpecTranslationKeys(
  value: unknown,
  path: string,
  messages: Readonly<Record<string, string>>,
): unknown {
  if (Array.isArray(value)) {
    return value.map((entry, index) => addSpecTranslationKeys(entry, `${path}.${index}`, messages));
  }
  if (!value || typeof value !== 'object') return value;
  const result = Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      addSpecTranslationKeys(entry, `${path}.${key}`, messages),
    ]),
  );
  if (
    !result.i18n &&
    ['label', 'description', 'text'].some((suffix) => `${path}.${suffix}` in messages)
  ) {
    result.i18n = path;
  }
  return result;
}
