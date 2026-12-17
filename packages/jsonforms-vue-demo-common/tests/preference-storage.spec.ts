import { expect, test, vi } from 'vitest';
import { effectScope } from 'vue';
import {
  isDemoLocale,
  useDemoLocalePreference,
  useDemoPreference,
} from '../src/app/preferenceStorage';

const isLayout = (value: unknown) => value === '' || value === 'demo-and-data';

test('reads JSON and legacy text while rejecting invalid preferences', () => {
  const storage = {
    getItem: vi.fn(() => '"demo-and-data"'),
    setItem: vi.fn(),
  };
  const layout = useDemoPreference<'' | 'demo-and-data'>('layout', '', isLayout, { storage });
  expect(layout.value).toBe('demo-and-data');
  layout.value = '';
  expect(storage.setItem).toHaveBeenCalledWith('layout', '""');

  storage.getItem.mockReturnValueOnce('bg').mockReturnValueOnce('{"locale":"de"}');
  expect(useDemoPreference('locale', 'en', isDemoLocale, { storage, legacyText: true }).value).toBe(
    'bg',
  );
  expect(useDemoPreference('locale', 'en', isDemoLocale, { storage }).value).toBe('en');
  expect(isDemoLocale('invalid_locale')).toBe(false);
});

test('storage denial leaves preferences usable in memory', () => {
  const deny = () => {
    throw new Error('storage unavailable');
  };
  const storage = { getItem: deny, setItem: deny };
  const layout = useDemoPreference<'' | 'demo-and-data'>('layout', '', isLayout, { storage });
  expect(layout.value).toBe('');
  layout.value = 'demo-and-data';
  expect(layout.value).toBe('demo-and-data');
});

test('hydrates asynchronously without writing back the initial setting', async () => {
  const storage = {
    getItem: async () => '"demo-and-data"',
    setItem: vi.fn(async () => undefined),
  };
  const layout = useDemoPreference<'' | 'demo-and-data'>('layout', '', isLayout, { storage });
  expect(layout.value).toBe('');
  await vi.waitFor(() => expect(layout.value).toBe('demo-and-data'));
  expect(storage.setItem).not.toHaveBeenCalled();
});

test('keeps recent user changes and serializes asynchronous writes', async () => {
  let finishRead!: (value: string) => void;
  let finishWrite!: () => void;
  const stored = new Promise<string>((resolve) => (finishRead = resolve));
  const firstWrite = new Promise<void>((resolve) => (finishWrite = resolve));
  const storage = {
    getItem: () => stored,
    setItem: vi.fn().mockReturnValueOnce(firstWrite).mockResolvedValue(undefined),
  };
  const layout = useDemoPreference<'' | 'demo-and-data'>('layout', '', isLayout, { storage });
  layout.value = 'demo-and-data';
  layout.value = '';
  expect(storage.setItem).toHaveBeenCalledTimes(1);

  finishRead('"demo-and-data"');
  await stored;
  expect(layout.value).toBe('');

  finishWrite();
  await vi.waitFor(() => expect(storage.setItem).toHaveBeenCalledTimes(2));
  expect(storage.setItem).toHaveBeenLastCalledWith('layout', '""');
});

test('persists browser language separately from an explicit locale with the same code', () => {
  const navigator = { language: 'en' };
  const window = new EventTarget();
  vi.stubGlobal('navigator', navigator);
  vi.stubGlobal('window', window);
  const scope = effectScope();
  const storage = { getItem: vi.fn(() => '"en"'), setItem: vi.fn() };
  const changeBrowser = (language: string) => {
    navigator.language = language;
    window.dispatchEvent(new Event('languagechange'));
  };
  try {
    const { locale, localePreference } = scope.run(() =>
      useDemoLocalePreference('antdv', { storage }),
    )!;
    expect(locale.value).toBe('en');
    expect(localePreference.value).toBe('en');
    localePreference.value = 'browser';
    expect(storage.setItem).toHaveBeenCalledWith('antdv-example-locale', '"browser"');
    expect(locale.value).toBe('en');
    changeBrowser('bg-BG');
    expect(locale.value).toBe('bg-BG');
    expect(storage.setItem).toHaveBeenCalledTimes(1);

    locale.value = 'de';
    changeBrowser('bg');
    expect(localePreference.value).toBe('de');
    expect(locale.value).toBe('de');

    storage.getItem.mockReturnValueOnce('"browser"');
    const restored = scope.run(() => useDemoLocalePreference('antdv', { storage }))!;
    expect(restored.locale.value).toBe('bg');
    changeBrowser('invalid_locale');
    expect(restored.locale.value).toBe('en');
  } finally {
    scope.stop();
    vi.unstubAllGlobals();
  }
});
