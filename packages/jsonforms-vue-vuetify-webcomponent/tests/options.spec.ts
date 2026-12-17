import DayJsAdapter from '@date-io/dayjs';
import { createVuetify } from 'vuetify';
import { md1, md2, md3 } from 'vuetify/blueprints';
import { VuetifyDateAdapter } from 'vuetify/date/adapters/vuetify';
import { expect, it, vi } from 'vitest';
import {
  createVuetifyOptions,
  isValidVuetifyOptions,
  type VuetifyOptions,
} from '../src/plugins/options';
import { createAppStore } from '../src/store';

it('accepts options objects as properties or JSON attributes and rejects non-objects', () => {
  for (const value of [{}, '{}', undefined, null, 'null']) {
    expect(isValidVuetifyOptions(value)).toBe(true);
  }
  for (const value of [[], '[]', true, 'true', 4, '4', '"text"', 'invalid']) {
    expect(isValidVuetifyOptions(value)).toBe(false);
  }
});

it.each(['mdi', 'fa'])('adds %s aliases without rewriting host options', (defaultSet) => {
  const aliases = Object.freeze({ calendar: 'host-calendar' });
  const icons = Object.freeze({ defaultSet, aliases });
  const options = Object.freeze({ icons });
  const first = createVuetifyOptions(createAppStore({ vuetifyOptions: options }));
  expect(first.icons?.aliases?.calendar).toBe('host-calendar');
  expect(first.icons?.aliases?.close).toBeDefined();
  expect(options.icons.aliases).toEqual({ calendar: 'host-calendar' });
  const next = createVuetifyOptions(createAppStore({ vuetifyOptions: {} }));
  expect(next.icons?.aliases?.calendar).not.toBe('host-calendar');
});

it.each([
  ['md1', md1],
  ['md2', md2],
  ['md3', md3],
] as const)('retains Vuetify’s %s blueprint and configured defaults', (blueprint, expected) => {
  const vuetifyOptions = { blueprint, defaults: { VTextField: { variant: 'outlined' } } };
  const options = createVuetifyOptions(createAppStore({ vuetifyOptions }));
  expect(options.blueprint).toBe(expected);
  expect(createVuetify(options).defaults.value?.VTextField?.variant).toBe('outlined');
});

it('preserves user date adapter factories and localizes a named Day.js adapter', () => {
  class CustomAdapter extends VuetifyDateAdapter {}
  const adapter = createVuetify(
    createVuetifyOptions(createAppStore({ vuetifyOptions: { date: { adapter: CustomAdapter } } })),
  );
  expect(adapter.date.instance).toBeInstanceOf(CustomAdapter);
  const dayjs = createVuetify(
    createVuetifyOptions(
      createAppStore({ vuetifyOptions: { date: { adapter: 'dayjs' }, locale: { locale: 'fr' } } }),
    ),
  );
  expect(dayjs.date.instance).toBeInstanceOf(DayJsAdapter);
  expect(dayjs.date.instance.locale).toMatchObject({ name: 'fr' });

  const locale = Object.freeze({ en: 'en-gb' });
  const authored = createVuetifyOptions(
    createAppStore({ vuetifyOptions: { date: { adapter: 'dayjs', locale } } }),
  );
  expect(authored.date?.locale).toEqual(locale);
});

it('falls back to built-in dates, blueprint and theme when named options are unknown', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    // JavaScript hosts can pass strings outside the TypeScript option union.
    const vuetifyOptions = {
      blueprint: 'missing',
      date: { adapter: 'missing' },
      icons: { defaultSet: 'missing' },
      theme: { defaultTheme: 'missing' },
    } as unknown as VuetifyOptions;
    const options = createVuetifyOptions(createAppStore({ dark: true, vuetifyOptions }));
    expect(options.blueprint).toBeUndefined();
    expect(options.theme).toMatchObject({ defaultTheme: 'dark' });
    expect(vuetifyOptions.theme).toEqual({ defaultTheme: 'missing' });
    expect(createVuetify(options).date.instance).toBeInstanceOf(VuetifyDateAdapter);
    expect(warn).toHaveBeenCalledWith('Unknown blueprint: missing');
    expect(warn).toHaveBeenCalledWith('Unknown date adapter: missing');
    expect(warn).toHaveBeenCalledWith('Unknown iconSet: missing');
  } finally {
    warn.mockRestore();
  }
});
