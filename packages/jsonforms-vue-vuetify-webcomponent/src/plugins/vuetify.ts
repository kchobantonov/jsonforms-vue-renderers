import { createVuetify } from 'vuetify';

// just make sure that the locales are loaded

import { type AppStore } from '../store';
import { watch } from 'vue';
import { createVuetifyOptions } from './options';

export default function buildVuetify(appStore: AppStore) {
  // The element's defaults provider applies the current defaults, including removals.
  const vuetify = createVuetify({ ...createVuetifyOptions(appStore), defaults: {} });

  watch(
    () => appStore.locale,
    (locale: string) => {
      vuetify.locale.current.value = locale;
    },
    { immediate: true },
  );

  return vuetify;
}
