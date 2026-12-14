import { expect, test, vi } from 'vitest';
import { isDemoLocale, useDemoPreference } from '../src/app/preferenceStorage';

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
