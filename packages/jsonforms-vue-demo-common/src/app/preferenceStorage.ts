import { computed, getCurrentScope, onScopeDispose, ref, watch, type Ref } from 'vue';
import type { DemoMode } from './demoFormHost';

export interface DemoPreferenceStorage {
  getItem(key: string): string | null | Promise<string | null>;
  setItem(key: string, value: string): void | Promise<void>;
}

interface PreferenceOptions {
  storage?: DemoPreferenceStorage | null;
  legacyText?: boolean;
}

const browserStorage: DemoPreferenceStorage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};

function decodePreference<T>(
  raw: string | null,
  fallback: T,
  isValid: (value: unknown) => boolean,
  legacyText: boolean,
): T {
  if (raw === null) return fallback;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    value = legacyText ? raw : undefined;
  }
  return isValid(value) ? (value as T) : fallback;
}

export function useDemoPreference<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => boolean,
  { storage = browserStorage, legacyText = false }: PreferenceOptions = {},
): Ref<T> {
  const data = ref(fallback) as Ref<T>;
  let pendingRead: Promise<string | null> | undefined;
  const decode = (raw: string | null) => decodePreference(raw, fallback, isValid, legacyText);
  try {
    const stored = storage?.getItem(key);
    if (typeof stored === 'object' && stored !== null) pendingRead = stored;
    else data.value = decode(stored ?? null);
  } catch {
    // Missing or blocked storage leaves the in-memory default in use.
  }

  let edited = false;
  let hydrating = false;
  let pendingWrite: Promise<void> | undefined;
  function write(value: string) {
    try {
      return storage?.setItem(key, value);
    } catch {
      // Keep the current preference when persistence is unavailable.
    }
  }

  watch(
    data,
    (value) => {
      if (hydrating) return;
      edited = true;
      const serialized = JSON.stringify(value ?? null);
      const result = pendingWrite ? pendingWrite.then(() => write(serialized)) : write(serialized);
      pendingWrite = result?.catch(() => undefined);
    },
    { deep: true, flush: 'sync' },
  );

  void pendingRead
    ?.then((stored) => {
      if (edited) return;
      hydrating = true;
      try {
        data.value = decode(stored);
      } finally {
        hydrating = false;
      }
    })
    .catch(() => undefined);

  return data;
}

export function isDemoLocale(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    return Intl.getCanonicalLocales(value).length === 1;
  } catch {
    return false;
  }
}

export const demoBrowserLocale = 'browser';

export function useDemoLocalePreference(renderer: string, options?: PreferenceOptions) {
  const localePreference = useDemoPreference<string>(
    `${renderer}-example-locale`,
    'en',
    (value) => value === demoBrowserLocale || isDemoLocale(value),
    options,
  );
  const readBrowserLocale = () => {
    const language = typeof navigator === 'undefined' ? undefined : navigator.language;
    return isDemoLocale(language) ? language : 'en';
  };
  const browserLocale = ref(readBrowserLocale());
  const target = typeof window === 'undefined' ? undefined : window;
  const onLanguageChange = () => (browserLocale.value = readBrowserLocale());
  target?.addEventListener('languagechange', onLanguageChange);
  if (getCurrentScope())
    onScopeDispose(() => target?.removeEventListener('languagechange', onLanguageChange));

  const locale = computed({
    get: () =>
      localePreference.value === demoBrowserLocale ? browserLocale.value : localePreference.value,
    set: (value: string) => (localePreference.value = value),
  });
  return { locale, localePreference };
}

export function useDemoViewPreferences(renderer: string) {
  const prefix = `${renderer}-example-`;
  return {
    ...useDemoLocalePreference(renderer),
    mode: useDemoPreference<DemoMode>(
      prefix + 'mode',
      'system',
      (value) => value === 'system' || value === 'light' || value === 'dark',
    ),
    layout: useDemoPreference<'' | 'demo-and-data'>(
      prefix + 'layout',
      '',
      (value) => value === '' || value === 'demo-and-data',
    ),
  };
}
