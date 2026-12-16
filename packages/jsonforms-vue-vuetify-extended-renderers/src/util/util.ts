export {
  parseAndTransformUISchemaRegistryEntries,
  resolveUISchemaValidations,
} from '@chobantonov/jsonforms-vue-extended-renderers';

export const getLightDarkTheme = (
  dark: boolean,
  currentTheme: string,
  exists: (theme: string) => boolean,
  isDark = (theme: string) => theme.endsWith('Dark') || theme.includes('dark'),
) => {
  const fallback = dark ? 'dark' : 'light';
  if (!currentTheme || !exists(currentTheme)) return fallback;
  if (dark === isDark(currentTheme)) return currentTheme;

  const variants = dark ? darkVariants(currentTheme) : lightVariants(currentTheme);
  return variants.find((name) => exists(name) && isDark(name) === dark) ?? fallback;
};

function darkVariants(theme: string) {
  if (theme.endsWith('Light')) return [theme.slice(0, -'Light'.length) + 'Dark'];
  if (theme.includes('light')) return [theme.replace('light', 'dark')];
  return [theme + 'Dark'];
}

function lightVariants(theme: string) {
  if (theme.endsWith('Dark')) {
    const base = theme.slice(0, -'Dark'.length);
    return [base + 'Light', base];
  }
  if (theme.includes('dark')) return [theme.replace('dark', 'light')];
  return [];
}
