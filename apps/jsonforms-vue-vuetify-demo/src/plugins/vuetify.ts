import { createVuetify, type Blueprint } from 'vuetify';
import { md1, md2, md3 } from 'vuetify/blueprints';

import '@fortawesome/fontawesome-free/css/all.css';
import '@mdi/font/css/materialdesignicons.css';

import { bg, de, en } from 'vuetify/locale';
import 'vuetify/styles';
// just make sure that the locales are loaded

import { faIconAliases, mdiIconAliases } from '@jsonforms/vue-vuetify';
import { watch } from 'vue';
import * as components from 'vuetify/components';
import * as directives from 'vuetify/directives';
import { fa, aliases as faAliases } from 'vuetify/iconsets/fa';
import { mdi, aliases as mdiAliases } from 'vuetify/iconsets/mdi';
import { appFaAliases } from '../icons/fa';
import { appMdiAliases } from '../icons/mdi';
import { useAppStore } from '../store';
import { themes } from './themes';
import { getLightDarkTheme } from '@chobantonov/jsonforms-vue-vuetify-extended-renderers';
import { useMediaQuery } from '@vueuse/core';

function toIconSetAliases(iconset: string) {
  // we can add vue-vuetify icons setoverrides here if needed or use the default provided base on the iconset

  if (iconset === 'fa') {
    // override vuetify calendar to use fa-regular calendar instead of fa-solid
    return {
      ...faAliases,
      calendar: 'far fa-calendar',
      ...faIconAliases,
      ...appFaAliases,
    };
  }

  // default
  return { ...mdiAliases, ...mdiIconAliases, ...appMdiAliases };
}

function toBlueprint(value: string): Blueprint {
  if (value === 'md1') {
    return md1;
  }
  if (value === 'md2') {
    return md2;
  }
  if (value === 'md3') {
    return md3;
  }
  // default
  return md1;
}

function createVuetifyInstance(appStore: ReturnType<typeof useAppStore>) {
  let defaultTheme = appStore.theme;
  const themeNames = ['light', 'dark', 'system', ...Object.keys(themes ?? {})];

  if (!themeNames.includes(defaultTheme)) {
    defaultTheme = appStore.dark === undefined ? 'system' : appStore.dark ? 'dark' : 'light';

    if (defaultTheme === 'system') {
      const isPreferredDark = useMediaQuery('(prefers-color-scheme: dark)');

      appStore.theme = getLightDarkTheme(
        appStore.dark ?? isPreferredDark.value,
        appStore.theme,
        (theme) => themeNames.includes(theme),
      );
    } else {
      appStore.theme = defaultTheme;
    }
  }

  return createVuetify({
    components,
    directives,
    blueprint: toBlueprint(appStore.blueprint),
    locale: {
      locale: appStore.jsonforms.locale,
      fallback: 'en',
      messages: { en, bg, de },
    },
    icons: {
      defaultSet: appStore.iconset, // Set the default icon set
      sets: {
        mdi,
        fa,
      },
      aliases: toIconSetAliases(appStore.iconset),
    },
    theme: {
      defaultTheme: defaultTheme,
      themes: themes,
    },
    defaults: { VCheckbox: { color: 'primary' } },
  });
}

export default function buildVuetify() {
  const appStore = useAppStore();
  const vuetify = createVuetifyInstance(appStore);

  watch(
    () => appStore.jsonforms.locale,
    (locale: string) => {
      vuetify.locale.current.value = locale;
    },
  );

  return vuetify;
}
