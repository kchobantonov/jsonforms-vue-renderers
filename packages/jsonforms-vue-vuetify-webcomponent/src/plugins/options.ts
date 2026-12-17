import type { VuetifyOptions as VuetifyCreateOptions } from 'vuetify';
import { mergeDeep } from 'vuetify/lib/util/helpers.mjs';

import { md1, md2, md3 } from 'vuetify/blueprints';
import * as components from 'vuetify/components';
import * as directives from 'vuetify/directives';

import { aliases, mdi } from 'vuetify/iconsets/mdi';
import { aliases as faAliases, fa } from 'vuetify/iconsets/fa';

import DayJsAdapter from '@date-io/dayjs';
import dayjsBg from 'dayjs/locale/bg';
import dayjsDe from 'dayjs/locale/de';
import dayjsEn from 'dayjs/locale/en';
import dayjsEs from 'dayjs/locale/es';
import dayjsFr from 'dayjs/locale/fr';

import { bg, de, en, es, fr } from 'vuetify/locale';
import { faIconAliases, mdiIconAliases } from '@jsonforms/vue-vuetify';
import { jsonObjectValidator } from '@chobantonov/jsonforms-vue-extended-renderers';
import type { AppStore } from '../store';

export const defaultVuetifyOptions: VuetifyOptions = {
  'color-schema': 'system',
  components,
  directives,
  theme: {
    defaultTheme: 'system', // note that internally vuetify will handle that
  },
  icons: {
    defaultSet: 'mdi',
    aliases: { ...aliases, ...mdiIconAliases },
    sets: {
      mdi,
      fa,
    },
  },
  locale: {
    locale: 'en',
    fallback: 'en',
    messages: {
      bg,
      de,
      en,
      es,
      fr,
    },
  },
};

type DateOptions = NonNullable<VuetifyCreateOptions['date']>;
type DateAdapter = NonNullable<DateOptions['adapter']>;

export interface VuetifyOptions extends Omit<VuetifyCreateOptions, 'blueprint' | 'date'> {
  // Blueprint can be actual Blueprint object or string reference
  blueprint?: VuetifyCreateOptions['blueprint'] | 'md1' | 'md2' | 'md3';
  date?: Omit<DateOptions, 'adapter'> & { adapter?: DateAdapter | 'dayjs' };
  'color-schema'?: 'light' | 'dark' | 'system';
}

export interface Blueprint extends Omit<VuetifyCreateOptions, 'blueprint'> {}

type IconAliases = NonNullable<NonNullable<VuetifyCreateOptions['icons']>['aliases']>;
const libraryIconAliases = new Map<string, IconAliases>([
  ['mdi', { ...aliases, ...mdiIconAliases }],
  ['fa', { ...faAliases, calendar: 'far fa-calendar', ...faIconAliases }],
]);

function applyIconAliases(result: VuetifyCreateOptions, icons?: VuetifyOptions['icons']) {
  if (!icons?.defaultSet) return;
  const name = icons.defaultSet;
  const defaults = libraryIconAliases.get(name);
  if (defaults) {
    result.icons = {
      ...result.icons,
      aliases: { ...result.icons?.aliases, ...defaults, ...icons.aliases },
    };
  } else if (!icons.sets?.[name]) {
    console.warn(`Unknown iconSet: ${name}`);
  }
}

function resolveDateOptions(
  adapter: DateAdapter | 'dayjs',
  date: Omit<DateOptions, 'adapter'>,
): DateOptions {
  const resolved = resolveDateAdapter(adapter);
  if (resolved === DayJsAdapter && date.locale === undefined) {
    return {
      ...date,
      adapter: resolved,
      locale: { bg: dayjsBg, de: dayjsDe, en: dayjsEn, es: dayjsEs, fr: dayjsFr },
    };
  }
  return resolved ? { ...date, adapter: resolved } : date;
}

export function createVuetifyOptions(appStore: AppStore): VuetifyCreateOptions {
  const options = appStore.vuetifyOptions;
  const vuetifyOptions = mergeDeep(defaultVuetifyOptions, options) as VuetifyCreateOptions;
  applyIconAliases(vuetifyOptions, options.icons);
  if (options.blueprint !== undefined) {
    vuetifyOptions.blueprint = resolveBlueprint(options.blueprint);
  }
  if (options.date?.adapter) {
    const { adapter, ...date } = options.date;
    vuetifyOptions.date = resolveDateOptions(adapter, date);
  }
  vuetifyOptions.theme = resolveVuetifyTheme(vuetifyOptions.theme, appStore.dark);
  return vuetifyOptions;
}

export function resolveVuetifyTheme(
  theme: VuetifyOptions['theme'],
  dark: boolean | undefined,
): VuetifyOptions['theme'] {
  if (!theme || !theme.defaultTheme) return theme;
  const name = theme.defaultTheme;
  if (
    ['light', 'dark', 'system'].includes(name) ||
    Object.prototype.hasOwnProperty.call(theme.themes ?? {}, name)
  )
    return theme;
  return { ...theme, defaultTheme: dark === undefined ? 'system' : dark ? 'dark' : 'light' };
}

function resolveBlueprint(blueprint: string | Blueprint): Blueprint | undefined {
  if (typeof blueprint !== 'string') return blueprint;
  switch (blueprint) {
    case 'md1':
      return md1;
    case 'md2':
      return md2;
    case 'md3':
      return md3;
    default:
      console.warn(`Unknown blueprint: ${blueprint}`);
      return undefined;
  }
}

function resolveDateAdapter(adapter: string | DateAdapter): DateAdapter | undefined {
  if (typeof adapter === 'function' || typeof adapter === 'object') return adapter;
  if (adapter === 'dayjs') return DayJsAdapter as unknown as DateAdapter;
  console.warn(`Unknown date adapter: ${adapter}`);
  return undefined;
}

export const isValidVuetifyOptions = jsonObjectValidator;
