import { computed } from 'vue';
import { presentationWarning, watchUIDiagnostics } from '../validation/uiDiagnostics';

type Section = 'group' | 'mixed' | 'accordion' | 'array';
type Defaults = { collapsed?: unknown } & Partial<Record<Section, { collapsed?: unknown }>>;

export function useCollapsedOption(local: () => unknown, config: () => unknown, section: Section) {
  const candidates = computed(() => {
    const defaults = (config() as { jsonformsExtended?: Defaults } | undefined)?.jsonformsExtended;
    return [local(), defaults?.[section]?.collapsed, defaults?.collapsed];
  });
  watchUIDiagnostics(() => {
    const supplied = candidates.value.find((value) => value !== undefined);
    return supplied === undefined || typeof supplied === 'boolean'
      ? []
      : [
          presentationWarning(
            'section.invalidCollapsed',
            'The collapsed option must be a boolean; the invalid value is ignored.',
          ),
        ];
  });
  return computed(() =>
    candidates.value.find((value): value is boolean => typeof value === 'boolean'),
  );
}
