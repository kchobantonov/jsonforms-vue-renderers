import { computed } from 'vue';
import type { useTheme } from 'vuetify';
import { getLightDarkTheme } from './util';

export function useResolvedVuetifyTheme(
  theme: ReturnType<typeof useTheme>,
  requestedTheme: () => string | undefined,
) {
  return computed(() => {
    const themes = theme.computedThemes.value;
    const exists = (name: string) => Object.prototype.hasOwnProperty.call(themes, name);
    const isDark = (name: string) => themes[name].dark;
    // A host can replace the palette before its theme provider changes the active name.
    const activeName = [theme.name.value, theme.global.name.value].find(exists) ?? 'light';
    const requested = requestedTheme() ?? '';
    const name = exists(requested)
      ? getLightDarkTheme(isDark(activeName), requested, exists, isDark)
      : activeName;
    return { name, dark: isDark(name) };
  });
}
