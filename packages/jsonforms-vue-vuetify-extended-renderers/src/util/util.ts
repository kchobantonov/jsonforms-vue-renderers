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
  if (!currentTheme || !exists(currentTheme)) {
    // fallback to default
    return dark ? 'dark' : 'light';
  }

  if (dark === isDark(currentTheme)) {
    return currentTheme;
  }

  let newTheme: string;

  if (dark) {
    // Switching to dark mode
    if (currentTheme.endsWith('Light')) {
      newTheme = currentTheme.replace('Light', 'Dark');
    } else if (currentTheme.includes('light')) {
      newTheme = currentTheme.replace('light', 'dark');
    } else {
      const darkVariant = currentTheme + 'Dark';
      newTheme = exists(darkVariant) ? darkVariant : 'dark';
    }
  } else {
    // Switching to light mode
    if (currentTheme.endsWith('Dark')) {
      const baseTheme = currentTheme.replace('Dark', '');
      const lightVariant = baseTheme + 'Light';
      newTheme = exists(lightVariant) ? lightVariant : exists(baseTheme) ? baseTheme : 'light';
    } else if (currentTheme.includes('dark')) {
      newTheme = currentTheme.replace('dark', 'light');
    } else {
      // Already light
      newTheme = currentTheme;
    }
  }

  // Final fallback
  if (!exists(newTheme) || dark !== isDark(newTheme)) {
    newTheme = dark ? 'dark' : 'light';
  }

  return newTheme;
};
