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

export function createVuetifyOptions(appStore: AppStore): VuetifyCreateOptions {
  const options = appStore.vuetifyOptions;
  const vuetifyOptions = mergeDeep(defaultVuetifyOptions, options) as VuetifyCreateOptions;
  const icons = options.icons;
  if (icons?.defaultSet === 'mdi' || icons?.defaultSet === 'fa') {
    const defaults =
      icons.defaultSet === 'mdi'
        ? { ...aliases, ...mdiIconAliases }
        : { ...faAliases, calendar: 'far fa-calendar', ...faIconAliases };
    vuetifyOptions.icons = {
      ...vuetifyOptions.icons,
      aliases: { ...vuetifyOptions.icons?.aliases, ...defaults, ...icons.aliases },
    };
  } else if (icons?.defaultSet && !icons.sets?.[icons.defaultSet]) {
    console.warn(`Unknown iconSet: ${icons.defaultSet}`);
  }

  if (options.blueprint !== undefined) {
    vuetifyOptions.blueprint = resolveBlueprint(options.blueprint);
  }

  if (options.date?.adapter) {
    const { adapter, ...date } = options.date;
    const resolvedAdapter = resolveDateAdapter(adapter);
    vuetifyOptions.date = resolvedAdapter ? { ...date, adapter: resolvedAdapter } : date;
    if (resolvedAdapter === DayJsAdapter && date.locale === undefined)
      vuetifyOptions.date.locale = {
        bg: dayjsBg,
        de: dayjsDe,
        en: dayjsEn,
        es: dayjsEs,
        fr: dayjsFr,
      };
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

export function isValidVuetifyOptions(value: any): boolean {
  if (value === null || value === undefined) return true;

  if (typeof value === 'string') {
    try {
      JSON.parse(value);
      return true;
    } catch {
      return false;
    }
  }

  if (typeof value === 'object') {
    return true; // Allow any object structure
  }

  return false;
}
